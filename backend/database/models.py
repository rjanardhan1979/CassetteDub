from sqlalchemy import Column, String, DateTime, Float, Boolean, Integer, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from .db import Base


def generate_uuid():
    return str(uuid.uuid4())


class Mixtape(Base):
    __tablename__ = "mixtapes"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False, default="Untitled Mixtape")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    output_format = Column(String, default="mp3")

    tracks = relationship("Track", back_populates="mixtape", cascade="all, delete-orphan", order_by="Track.position")


class Track(Base):
    __tablename__ = "tracks"

    id = Column(String, primary_key=True, default=generate_uuid)
    mixtape_id = Column(String, ForeignKey("mixtapes.id"), nullable=False)
    position = Column(Integer, nullable=False)
    youtube_url = Column(Text, nullable=False)
    video_title = Column(String, nullable=True)
    thumbnail_url = Column(Text, nullable=True)
    start_time = Column(Float, default=0.0)
    end_time = Column(Float, nullable=True)
    gap_after = Column(Float, default=0.0)
    fade_in = Column(Float, default=0.0)
    fade_out = Column(Float, default=0.0)
    crossfade = Column(Boolean, default=False)

    mixtape = relationship("Mixtape", back_populates="tracks")
