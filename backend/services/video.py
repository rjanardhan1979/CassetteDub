import subprocess
import asyncio
import tempfile
import os
from typing import List, Optional


async def run_ffmpeg(args: List[str]) -> subprocess.CompletedProcess:
    """Run FFmpeg command asynchronously."""
    loop = asyncio.get_event_loop()

    def _run():
        return subprocess.run(
            ["ffmpeg", "-y"] + args,
            capture_output=True,
            text=True
        )

    return await loop.run_in_executor(None, _run)


async def extract_video_snippet(
    input_path: str,
    output_path: str,
    start_time: float = 0.0,
    end_time: Optional[float] = None,
    fade_in: float = 0.0,
    fade_out: float = 0.0
) -> str:
    """Extract video snippet with optional fades."""
    args = ["-i", input_path]

    # Time range
    args.extend(["-ss", str(start_time)])
    if end_time is not None:
        duration = end_time - start_time
        args.extend(["-t", str(duration)])

    # Build filters for fades
    video_filters = []
    audio_filters = []

    if fade_in > 0:
        video_filters.append(f"fade=in:st=0:d={fade_in}")
        audio_filters.append(f"afade=in:st=0:d={fade_in}")

    if fade_out > 0 and end_time is not None:
        duration = end_time - start_time
        fade_start = max(0, duration - fade_out)
        video_filters.append(f"fade=out:st={fade_start}:d={fade_out}")
        audio_filters.append(f"afade=out:st={fade_start}:d={fade_out}")

    if video_filters or audio_filters:
        filter_complex = []
        if video_filters:
            args.extend(["-vf", ",".join(video_filters)])
        if audio_filters:
            args.extend(["-af", ",".join(audio_filters)])

    # Output settings
    args.extend([
        "-codec:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-codec:a", "aac",
        "-b:a", "192k",
        output_path
    ])

    result = await run_ffmpeg(args)
    if result.returncode != 0:
        raise Exception(f"FFmpeg error: {result.stderr}")

    return output_path


async def concatenate_video(input_paths: List[str], output_path: str) -> str:
    """Concatenate multiple video files."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
        for path in input_paths:
            f.write(f"file '{path}'\n")
        list_path = f.name

    try:
        result = await run_ffmpeg([
            "-f", "concat",
            "-safe", "0",
            "-i", list_path,
            "-codec:v", "libx264",
            "-preset", "fast",
            "-crf", "23",
            "-codec:a", "aac",
            "-b:a", "192k",
            output_path
        ])

        if result.returncode != 0:
            raise Exception(f"FFmpeg error: {result.stderr}")

        return output_path

    finally:
        if os.path.exists(list_path):
            os.remove(list_path)


async def add_video_silence(input_path: str, output_path: str, duration: float) -> str:
    """Add black frames with silence to the end of a video."""
    # First get video properties
    result = await run_ffmpeg([
        "-i", input_path,
        "-t", str(duration),
        "-vf", "geq=0:128:128",
        "-af", f"aevalsrc=0:d={duration}",
        "-codec:v", "libx264",
        "-preset", "fast",
        "-codec:a", "aac",
        "silence_temp.mp4"
    ])

    # Then concatenate
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
        f.write(f"file '{input_path}'\n")
        f.write(f"file 'silence_temp.mp4'\n")
        list_path = f.name

    try:
        result = await run_ffmpeg([
            "-f", "concat",
            "-safe", "0",
            "-i", list_path,
            "-codec", "copy",
            output_path
        ])

        if result.returncode != 0:
            raise Exception(f"FFmpeg error: {result.stderr}")

        return output_path

    finally:
        if os.path.exists(list_path):
            os.remove(list_path)
        if os.path.exists("silence_temp.mp4"):
            os.remove("silence_temp.mp4")
