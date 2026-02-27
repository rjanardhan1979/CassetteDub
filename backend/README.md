# CassetteDub Backend

FastAPI backend for the CassetteDub mixtape creator.

## Requirements

- Python 3.11+
- FFmpeg (must be in PATH)
- yt-dlp

## Setup

1. Create a virtual environment:
```bash
python -m venv venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Ensure FFmpeg is installed and in your PATH:
```bash
ffmpeg -version
```

4. Run the server:
```bash
python main.py
```

Or with uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/health` - Health check

### YouTube
- `GET /api/youtube/info?url=` - Fetch video metadata
- `GET /api/youtube/waveform?url=` - Get waveform data
- `POST /api/youtube/preview` - Generate audio preview

### Mixtapes
- `GET /api/mixtapes` - List all mixtapes
- `POST /api/mixtapes` - Create mixtape
- `GET /api/mixtapes/{id}` - Get mixtape with tracks
- `PUT /api/mixtapes/{id}` - Update mixtape
- `DELETE /api/mixtapes/{id}` - Delete mixtape

### Tracks
- `POST /api/mixtapes/{id}/tracks` - Add track
- `PUT /api/tracks/{id}` - Update track
- `DELETE /api/tracks/{id}` - Delete track
- `PUT /api/mixtapes/{id}/reorder` - Reorder tracks

### Export
- `POST /api/export/single` - Export single track
- `POST /api/export/mixtape/{id}` - Export full mixtape
- `GET /api/export/status/{job_id}` - Check progress
- `GET /api/export/download/{job_id}` - Download file
