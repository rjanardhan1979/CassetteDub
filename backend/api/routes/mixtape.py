from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from typing import List

from database.db import get_db
from database.models import Mixtape, Track
from models.schemas import (
    MixtapeCreate, MixtapeUpdate, MixtapeResponse, MixtapeListResponse,
    TrackCreate, TrackUpdate, TrackResponse, ReorderRequest
)

router = APIRouter(prefix="/mixtapes", tags=["mixtapes"])


@router.get("", response_model=List[MixtapeListResponse])
async def list_mixtapes(db: AsyncSession = Depends(get_db)):
    """List all saved mixtapes."""
    result = await db.execute(
        select(
            Mixtape.id,
            Mixtape.name,
            Mixtape.created_at,
            Mixtape.updated_at,
            Mixtape.output_format,
            func.count(Track.id).label("track_count")
        )
        .outerjoin(Track)
        .group_by(Mixtape.id)
        .order_by(Mixtape.updated_at.desc())
    )

    mixtapes = []
    for row in result:
        mixtapes.append(MixtapeListResponse(
            id=row.id,
            name=row.name,
            created_at=row.created_at,
            updated_at=row.updated_at,
            output_format=row.output_format,
            track_count=row.track_count
        ))

    return mixtapes


@router.post("", response_model=MixtapeResponse)
async def create_mixtape(data: MixtapeCreate, db: AsyncSession = Depends(get_db)):
    """Create a new mixtape."""
    mixtape = Mixtape(name=data.name, output_format=data.output_format)
    db.add(mixtape)
    await db.commit()
    await db.refresh(mixtape)
    # Return as dict to avoid lazy loading issues
    return {
        "id": mixtape.id,
        "name": mixtape.name,
        "created_at": mixtape.created_at,
        "updated_at": mixtape.updated_at,
        "output_format": mixtape.output_format,
        "tracks": []
    }


@router.get("/{mixtape_id}", response_model=MixtapeResponse)
async def get_mixtape(mixtape_id: str, db: AsyncSession = Depends(get_db)):
    """Get mixtape with all tracks."""
    result = await db.execute(
        select(Mixtape).where(Mixtape.id == mixtape_id)
    )
    mixtape = result.scalar_one_or_none()

    if not mixtape:
        raise HTTPException(status_code=404, detail="Mixtape not found")

    # Load tracks
    tracks_result = await db.execute(
        select(Track).where(Track.mixtape_id == mixtape_id).order_by(Track.position)
    )
    tracks = list(tracks_result.scalars().all())

    # Return as dict to avoid lazy loading issues
    return {
        "id": mixtape.id,
        "name": mixtape.name,
        "created_at": mixtape.created_at,
        "updated_at": mixtape.updated_at,
        "output_format": mixtape.output_format,
        "tracks": [
            {
                "id": t.id,
                "mixtape_id": t.mixtape_id,
                "position": t.position,
                "youtube_url": t.youtube_url,
                "video_title": t.video_title,
                "thumbnail_url": t.thumbnail_url,
                "start_time": t.start_time,
                "end_time": t.end_time,
                "gap_after": t.gap_after,
                "fade_in": t.fade_in,
                "fade_out": t.fade_out,
                "crossfade": t.crossfade,
            }
            for t in tracks
        ]
    }


@router.put("/{mixtape_id}", response_model=MixtapeResponse)
async def update_mixtape(
    mixtape_id: str,
    data: MixtapeUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update mixtape."""
    result = await db.execute(
        select(Mixtape).where(Mixtape.id == mixtape_id)
    )
    mixtape = result.scalar_one_or_none()

    if not mixtape:
        raise HTTPException(status_code=404, detail="Mixtape not found")

    if data.name is not None:
        mixtape.name = data.name
    if data.output_format is not None:
        mixtape.output_format = data.output_format

    await db.commit()
    await db.refresh(mixtape)

    # Load tracks
    tracks_result = await db.execute(
        select(Track).where(Track.mixtape_id == mixtape_id).order_by(Track.position)
    )
    tracks = list(tracks_result.scalars().all())

    # Return as dict to avoid lazy loading issues
    return {
        "id": mixtape.id,
        "name": mixtape.name,
        "created_at": mixtape.created_at,
        "updated_at": mixtape.updated_at,
        "output_format": mixtape.output_format,
        "tracks": [
            {
                "id": t.id,
                "mixtape_id": t.mixtape_id,
                "position": t.position,
                "youtube_url": t.youtube_url,
                "video_title": t.video_title,
                "thumbnail_url": t.thumbnail_url,
                "start_time": t.start_time,
                "end_time": t.end_time,
                "gap_after": t.gap_after,
                "fade_in": t.fade_in,
                "fade_out": t.fade_out,
                "crossfade": t.crossfade,
            }
            for t in tracks
        ]
    }


@router.delete("/{mixtape_id}")
async def delete_mixtape(mixtape_id: str, db: AsyncSession = Depends(get_db)):
    """Delete mixtape and all its tracks."""
    result = await db.execute(
        select(Mixtape).where(Mixtape.id == mixtape_id)
    )
    mixtape = result.scalar_one_or_none()

    if not mixtape:
        raise HTTPException(status_code=404, detail="Mixtape not found")

    await db.delete(mixtape)
    await db.commit()

    return {"message": "Mixtape deleted"}


# Track operations

@router.post("/{mixtape_id}/tracks", response_model=TrackResponse)
async def add_track(
    mixtape_id: str,
    data: TrackCreate,
    db: AsyncSession = Depends(get_db)
):
    """Add track to mixtape."""
    result = await db.execute(
        select(Mixtape).where(Mixtape.id == mixtape_id)
    )
    mixtape = result.scalar_one_or_none()

    if not mixtape:
        raise HTTPException(status_code=404, detail="Mixtape not found")

    # Get next position
    position_result = await db.execute(
        select(func.coalesce(func.max(Track.position), -1) + 1)
        .where(Track.mixtape_id == mixtape_id)
    )
    next_position = position_result.scalar()

    track = Track(
        mixtape_id=mixtape_id,
        position=next_position,
        youtube_url=data.youtube_url,
        video_title=data.video_title,
        thumbnail_url=data.thumbnail_url,
        start_time=data.start_time,
        end_time=data.end_time,
        gap_after=data.gap_after,
        fade_in=data.fade_in,
        fade_out=data.fade_out,
        crossfade=data.crossfade
    )

    db.add(track)
    await db.commit()
    await db.refresh(track)

    return track


@router.put("/{mixtape_id}/reorder")
async def reorder_tracks(
    mixtape_id: str,
    data: ReorderRequest,
    db: AsyncSession = Depends(get_db)
):
    """Reorder tracks in mixtape."""
    for position, track_id in enumerate(data.track_ids):
        await db.execute(
            select(Track)
            .where(Track.id == track_id, Track.mixtape_id == mixtape_id)
        )

    for position, track_id in enumerate(data.track_ids):
        result = await db.execute(
            select(Track).where(Track.id == track_id)
        )
        track = result.scalar_one_or_none()
        if track:
            track.position = position

    await db.commit()

    return {"message": "Tracks reordered"}


# Individual track operations
tracks_router = APIRouter(prefix="/tracks", tags=["tracks"])


@tracks_router.put("/{track_id}", response_model=TrackResponse)
async def update_track(
    track_id: str,
    data: TrackUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update track."""
    result = await db.execute(
        select(Track).where(Track.id == track_id)
    )
    track = result.scalar_one_or_none()

    if not track:
        raise HTTPException(status_code=404, detail="Track not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(track, field, value)

    await db.commit()
    await db.refresh(track)

    return track


@tracks_router.delete("/{track_id}")
async def delete_track(track_id: str, db: AsyncSession = Depends(get_db)):
    """Delete track."""
    result = await db.execute(
        select(Track).where(Track.id == track_id)
    )
    track = result.scalar_one_or_none()

    if not track:
        raise HTTPException(status_code=404, detail="Track not found")

    mixtape_id = track.mixtape_id
    position = track.position

    await db.delete(track)

    # Update positions of remaining tracks
    remaining = await db.execute(
        select(Track)
        .where(Track.mixtape_id == mixtape_id, Track.position > position)
        .order_by(Track.position)
    )

    for t in remaining.scalars():
        t.position -= 1

    await db.commit()

    return {"message": "Track deleted"}
