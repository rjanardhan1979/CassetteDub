import yt_dlp
import asyncio
import os
import tempfile
from typing import Optional
import hashlib


CACHE_DIR = os.path.join(tempfile.gettempdir(), "cassettedub_cache")
os.makedirs(CACHE_DIR, exist_ok=True)


def get_cache_path(url: str, suffix: str = ".webm") -> str:
    url_hash = hashlib.md5(url.encode()).hexdigest()
    return os.path.join(CACHE_DIR, f"{url_hash}{suffix}")


async def get_video_info(url: str) -> dict:
    """Fetch video metadata from YouTube URL."""
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": False,
    }

    def _extract():
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            return {
                "url": url,
                "title": info.get("title", "Unknown"),
                "duration": info.get("duration", 0),
                "thumbnail_url": info.get("thumbnail"),
            }

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _extract)


async def download_audio(url: str, force: bool = False) -> str:
    """Download audio from YouTube URL, returns path to cached file."""
    cache_path = get_cache_path(url, ".webm")

    if os.path.exists(cache_path) and not force:
        return cache_path

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": cache_path.replace(".webm", ".%(ext)s"),
        "quiet": True,
        "no_warnings": True,
        "postprocessors": [],
    }

    def _download():
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            ext = info.get("ext", "webm")
            actual_path = cache_path.replace(".webm", f".{ext}")
            return actual_path

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _download)


async def download_video(url: str, force: bool = False) -> str:
    """Download video from YouTube URL, returns path to cached file."""
    cache_path = get_cache_path(url, ".mp4")

    if os.path.exists(cache_path) and not force:
        return cache_path

    ydl_opts = {
        "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "outtmpl": cache_path,
        "quiet": True,
        "no_warnings": True,
        "merge_output_format": "mp4",
    }

    def _download():
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
            return cache_path

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _download)


def clear_cache():
    """Clear all cached files."""
    for file in os.listdir(CACHE_DIR):
        try:
            os.remove(os.path.join(CACHE_DIR, file))
        except:
            pass
