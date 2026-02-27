from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
import tempfile
import os

from models.schemas import VideoInfo, PreviewRequest
from services.youtube import get_video_info, download_audio
from services.audio import generate_waveform, extract_snippet

router = APIRouter(prefix="/youtube", tags=["youtube"])


@router.get("/info", response_model=VideoInfo)
async def fetch_video_info(url: str = Query(..., description="YouTube video URL")):
    """Fetch video metadata from YouTube URL."""
    try:
        info = await get_video_info(url)
        return VideoInfo(**info)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/waveform")
async def get_waveform(
    url: str = Query(..., description="YouTube video URL"),
    points: int = Query(1000, description="Number of waveform points")
):
    """Get waveform data for visualization."""
    try:
        audio_path = await download_audio(url)
        waveform = await generate_waveform(audio_path, points)
        return {"waveform": waveform}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/preview")
async def generate_preview(request: PreviewRequest):
    """Generate preview snippet and return as audio stream."""
    try:
        audio_path = await download_audio(request.url)

        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
            output_path = tmp.name

        await extract_snippet(
            audio_path,
            output_path,
            start_time=request.start_time,
            end_time=request.end_time,
            output_format="mp3"
        )

        def iterfile():
            with open(output_path, "rb") as f:
                yield from f
            os.remove(output_path)

        return StreamingResponse(
            iterfile(),
            media_type="audio/mpeg",
            headers={"Content-Disposition": "attachment; filename=preview.mp3"}
        )

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
