from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import tempfile
import os
import uuid
from typing import Dict

from database.db import get_db
from database.models import Mixtape, Track
from models.schemas import ExportRequest, ExportStatus, SingleExportRequest
from services.youtube import download_audio, download_video
from services.audio import extract_snippet, add_silence, concatenate_audio, crossfade_audio
from services.video import extract_video_snippet, concatenate_video

router = APIRouter(prefix="/export", tags=["export"])

# In-memory job storage (use Redis in production)
export_jobs: Dict[str, ExportStatus] = {}

EXPORT_DIR = os.path.join(tempfile.gettempdir(), "cassettedub_exports")
os.makedirs(EXPORT_DIR, exist_ok=True)


@router.post("/single", response_model=ExportStatus)
async def export_single_track(
    request: SingleExportRequest,
    background_tasks: BackgroundTasks
):
    """Export a single track snippet."""
    job_id = str(uuid.uuid4())
    export_jobs[job_id] = ExportStatus(job_id=job_id, status="pending")

    background_tasks.add_task(
        process_single_export,
        job_id,
        request
    )

    return export_jobs[job_id]


async def process_single_export(job_id: str, request: SingleExportRequest):
    """Background task to process single track export."""
    try:
        export_jobs[job_id].status = "processing"
        export_jobs[job_id].progress = 0.1

        # Download source
        if request.format == "mp4":
            source_path = await download_video(request.url)
        else:
            source_path = await download_audio(request.url)

        export_jobs[job_id].progress = 0.5

        # Extract snippet
        output_filename = f"{job_id}.{request.format}"
        output_path = os.path.join(EXPORT_DIR, output_filename)

        if request.format == "mp4":
            from services.video import extract_video_snippet
            await extract_video_snippet(
                source_path,
                output_path,
                start_time=request.start_time,
                end_time=request.end_time,
                fade_in=request.fade_in,
                fade_out=request.fade_out
            )
        else:
            await extract_snippet(
                source_path,
                output_path,
                start_time=request.start_time,
                end_time=request.end_time,
                fade_in=request.fade_in,
                fade_out=request.fade_out,
                output_format=request.format
            )

        export_jobs[job_id].progress = 1.0
        export_jobs[job_id].status = "completed"
        export_jobs[job_id].download_url = f"/api/export/download/{job_id}"

    except Exception as e:
        export_jobs[job_id].status = "failed"
        export_jobs[job_id].error = str(e)


@router.post("/mixtape/{mixtape_id}", response_model=ExportStatus)
async def export_mixtape(
    mixtape_id: str,
    request: ExportRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Export full mixtape."""
    # Verify mixtape exists
    result = await db.execute(
        select(Mixtape).where(Mixtape.id == mixtape_id)
    )
    mixtape = result.scalar_one_or_none()

    if not mixtape:
        raise HTTPException(status_code=404, detail="Mixtape not found")

    # Get tracks
    tracks_result = await db.execute(
        select(Track).where(Track.mixtape_id == mixtape_id).order_by(Track.position)
    )
    tracks = list(tracks_result.scalars().all())

    if not tracks:
        raise HTTPException(status_code=400, detail="Mixtape has no tracks")

    job_id = str(uuid.uuid4())
    export_jobs[job_id] = ExportStatus(job_id=job_id, status="pending")

    # Convert tracks to serializable format
    tracks_data = [
        {
            "youtube_url": t.youtube_url,
            "start_time": t.start_time,
            "end_time": t.end_time,
            "fade_in": t.fade_in,
            "fade_out": t.fade_out,
            "gap_after": t.gap_after,
            "crossfade": t.crossfade
        }
        for t in tracks
    ]

    background_tasks.add_task(
        process_mixtape_export,
        job_id,
        tracks_data,
        request.format,
        mixtape.name
    )

    return export_jobs[job_id]


async def process_mixtape_export(
    job_id: str,
    tracks: list,
    output_format: str,
    mixtape_name: str
):
    """Background task to process mixtape export."""
    temp_files = []

    try:
        export_jobs[job_id].status = "processing"
        total_tracks = len(tracks)

        processed_files = []

        for i, track in enumerate(tracks):
            export_jobs[job_id].progress = (i / total_tracks) * 0.8

            # Download source
            if output_format == "mp4":
                source_path = await download_video(track["youtube_url"])
            else:
                source_path = await download_audio(track["youtube_url"])

            # Create temp file for snippet
            with tempfile.NamedTemporaryFile(
                suffix=f".{output_format}",
                delete=False
            ) as tmp:
                snippet_path = tmp.name
                temp_files.append(snippet_path)

            # Extract snippet with fades
            if output_format == "mp4":
                await extract_video_snippet(
                    source_path,
                    snippet_path,
                    start_time=track["start_time"],
                    end_time=track["end_time"],
                    fade_in=track["fade_in"],
                    fade_out=track["fade_out"]
                )
            else:
                await extract_snippet(
                    source_path,
                    snippet_path,
                    start_time=track["start_time"],
                    end_time=track["end_time"],
                    fade_in=track["fade_in"],
                    fade_out=track["fade_out"],
                    output_format=output_format
                )

            # Add silence gap if needed (only for audio, and not for last track)
            if track["gap_after"] > 0 and i < total_tracks - 1 and output_format != "mp4":
                with tempfile.NamedTemporaryFile(
                    suffix=f".{output_format}",
                    delete=False
                ) as tmp:
                    gap_path = tmp.name
                    temp_files.append(gap_path)

                await add_silence(snippet_path, gap_path, track["gap_after"])
                processed_files.append(gap_path)
            else:
                processed_files.append(snippet_path)

        export_jobs[job_id].progress = 0.9

        # Concatenate all segments
        safe_name = "".join(c for c in mixtape_name if c.isalnum() or c in " -_").strip()
        output_filename = f"{safe_name}_{job_id[:8]}.{output_format}"
        output_path = os.path.join(EXPORT_DIR, output_filename)

        if output_format == "mp4":
            await concatenate_video(processed_files, output_path)
        else:
            await concatenate_audio(processed_files, output_path)

        export_jobs[job_id].progress = 1.0
        export_jobs[job_id].status = "completed"
        export_jobs[job_id].download_url = f"/api/export/download/{job_id}"

        # Store the actual filename for download
        export_jobs[job_id].error = output_filename  # Hack: using error field to store filename

    except Exception as e:
        export_jobs[job_id].status = "failed"
        export_jobs[job_id].error = str(e)

    finally:
        # Cleanup temp files
        for path in temp_files:
            try:
                if os.path.exists(path):
                    os.remove(path)
            except:
                pass


@router.get("/status/{job_id}", response_model=ExportStatus)
async def get_export_status(job_id: str):
    """Check export progress."""
    if job_id not in export_jobs:
        raise HTTPException(status_code=404, detail="Export job not found")

    return export_jobs[job_id]


@router.get("/download/{job_id}")
async def download_export(job_id: str):
    """Download completed export file."""
    if job_id not in export_jobs:
        raise HTTPException(status_code=404, detail="Export job not found")

    job = export_jobs[job_id]

    if job.status != "completed":
        raise HTTPException(status_code=400, detail="Export not ready")

    # Find the file
    for filename in os.listdir(EXPORT_DIR):
        if job_id in filename or (job.error and job.error == filename):
            file_path = os.path.join(EXPORT_DIR, filename)
            if os.path.exists(file_path):
                return FileResponse(
                    file_path,
                    filename=filename,
                    media_type="application/octet-stream"
                )

    raise HTTPException(status_code=404, detail="Export file not found")
