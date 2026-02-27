import subprocess
import asyncio
import tempfile
import os
import json
from typing import List, Optional
import numpy as np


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


async def run_ffprobe(args: List[str]) -> subprocess.CompletedProcess:
    """Run FFprobe command asynchronously."""
    loop = asyncio.get_event_loop()

    def _run():
        return subprocess.run(
            ["ffprobe"] + args,
            capture_output=True,
            text=True
        )

    return await loop.run_in_executor(None, _run)


async def get_duration(input_path: str) -> float:
    """Get duration of audio/video file in seconds."""
    result = await run_ffprobe([
        "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "json",
        input_path
    ])

    if result.returncode == 0:
        data = json.loads(result.stdout)
        return float(data["format"]["duration"])
    return 0.0


async def generate_waveform(input_path: str, points: int = 1000) -> List[float]:
    """Generate waveform data from audio file."""
    with tempfile.NamedTemporaryFile(suffix=".raw", delete=False) as tmp:
        tmp_path = tmp.name

    try:
        # Extract raw PCM audio
        await run_ffmpeg([
            "-i", input_path,
            "-ac", "1",
            "-ar", "8000",
            "-f", "s16le",
            tmp_path
        ])

        # Read and process PCM data
        with open(tmp_path, "rb") as f:
            raw_data = f.read()

        samples = np.frombuffer(raw_data, dtype=np.int16).astype(np.float32)

        if len(samples) == 0:
            return [0.0] * points

        # Normalize
        max_val = np.max(np.abs(samples))
        if max_val > 0:
            samples = samples / max_val

        # Downsample to desired points
        chunk_size = max(1, len(samples) // points)
        waveform = []

        for i in range(0, len(samples), chunk_size):
            chunk = samples[i:i + chunk_size]
            waveform.append(float(np.max(np.abs(chunk))))

        # Ensure exact number of points
        if len(waveform) > points:
            waveform = waveform[:points]
        while len(waveform) < points:
            waveform.append(0.0)

        return waveform

    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


async def extract_snippet(
    input_path: str,
    output_path: str,
    start_time: float = 0.0,
    end_time: Optional[float] = None,
    fade_in: float = 0.0,
    fade_out: float = 0.0,
    output_format: str = "mp3"
) -> str:
    """Extract audio snippet with optional fades."""
    args = ["-i", input_path]

    # Time range
    args.extend(["-ss", str(start_time)])
    if end_time is not None:
        duration = end_time - start_time
        args.extend(["-t", str(duration)])

    # Build filter for fades
    filters = []
    if fade_in > 0:
        filters.append(f"afade=in:st=0:d={fade_in}")
    if fade_out > 0 and end_time is not None:
        duration = end_time - start_time
        fade_start = max(0, duration - fade_out)
        filters.append(f"afade=out:st={fade_start}:d={fade_out}")

    if filters:
        args.extend(["-af", ",".join(filters)])

    # Output settings
    if output_format == "mp3":
        args.extend(["-codec:a", "libmp3lame", "-q:a", "2"])
    elif output_format == "mp4":
        args.extend(["-codec:a", "aac", "-b:a", "192k"])

    args.append(output_path)

    result = await run_ffmpeg(args)
    if result.returncode != 0:
        raise Exception(f"FFmpeg error: {result.stderr}")

    return output_path


async def add_silence(input_path: str, output_path: str, duration: float) -> str:
    """Add silence to the end of an audio file."""
    result = await run_ffmpeg([
        "-i", input_path,
        "-af", f"apad=pad_dur={duration}",
        "-codec:a", "libmp3lame",
        "-q:a", "2",
        output_path
    ])

    if result.returncode != 0:
        raise Exception(f"FFmpeg error: {result.stderr}")

    return output_path


async def concatenate_audio(input_paths: List[str], output_path: str) -> str:
    """Concatenate multiple audio files."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
        for path in input_paths:
            f.write(f"file '{path}'\n")
        list_path = f.name

    try:
        result = await run_ffmpeg([
            "-f", "concat",
            "-safe", "0",
            "-i", list_path,
            "-codec:a", "libmp3lame",
            "-q:a", "2",
            output_path
        ])

        if result.returncode != 0:
            raise Exception(f"FFmpeg error: {result.stderr}")

        return output_path

    finally:
        if os.path.exists(list_path):
            os.remove(list_path)


async def crossfade_audio(input1: str, input2: str, output_path: str, duration: float = 2.0) -> str:
    """Crossfade two audio files."""
    result = await run_ffmpeg([
        "-i", input1,
        "-i", input2,
        "-filter_complex", f"[0][1]acrossfade=d={duration}:c1=tri:c2=tri",
        "-codec:a", "libmp3lame",
        "-q:a", "2",
        output_path
    ])

    if result.returncode != 0:
        raise Exception(f"FFmpeg error: {result.stderr}")

    return output_path
