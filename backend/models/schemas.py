from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# YouTube schemas
class VideoInfo(BaseModel):
    url: str
    title: str
    duration: float
    thumbnail_url: Optional[str] = None


class PreviewRequest(BaseModel):
    url: str
    start_time: float = 0.0
    end_time: Optional[float] = None


# Track schemas
class TrackBase(BaseModel):
    youtube_url: str
    video_title: Optional[str] = None
    thumbnail_url: Optional[str] = None
    start_time: float = 0.0
    end_time: Optional[float] = None
    gap_after: float = 0.0
    fade_in: float = 0.0
    fade_out: float = 0.0
    crossfade: bool = False


class TrackCreate(TrackBase):
    pass


class TrackUpdate(BaseModel):
    youtube_url: Optional[str] = None
    video_title: Optional[str] = None
    thumbnail_url: Optional[str] = None
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    gap_after: Optional[float] = None
    fade_in: Optional[float] = None
    fade_out: Optional[float] = None
    crossfade: Optional[bool] = None


class TrackResponse(TrackBase):
    id: str
    mixtape_id: str
    position: int

    class Config:
        from_attributes = True


# Mixtape schemas
class MixtapeBase(BaseModel):
    name: str = "Untitled Mixtape"
    output_format: str = "mp3"


class MixtapeCreate(MixtapeBase):
    pass


class MixtapeUpdate(BaseModel):
    name: Optional[str] = None
    output_format: Optional[str] = None


class MixtapeResponse(MixtapeBase):
    id: str
    created_at: datetime
    updated_at: datetime
    tracks: List[TrackResponse] = []

    class Config:
        from_attributes = True


class MixtapeListResponse(BaseModel):
    id: str
    name: str
    created_at: datetime
    updated_at: datetime
    track_count: int
    output_format: str


class ReorderRequest(BaseModel):
    track_ids: List[str]


# Export schemas
class ExportRequest(BaseModel):
    format: str = "mp3"


class ExportStatus(BaseModel):
    job_id: str
    status: str  # pending, processing, completed, failed
    progress: float = 0.0
    download_url: Optional[str] = None
    error: Optional[str] = None


class SingleExportRequest(BaseModel):
    url: str
    start_time: float = 0.0
    end_time: Optional[float] = None
    format: str = "mp3"
    fade_in: float = 0.0
    fade_out: float = 0.0
