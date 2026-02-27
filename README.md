# CassetteDub

Create personal mixtapes by stitching YouTube video/audio snippets with transitions.

## Features

- Fetch YouTube videos and visualize their audio waveform
- Select precise time ranges with drag-and-drop on the waveform
- Add fade in/out effects and silence gaps between tracks
- Drag-and-drop reordering of tracks
- Save and load mixtapes
- Export as MP3 or MP4

## Tech Stack

- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS
- **Backend:** Python 3.11+ + FastAPI + SQLite
- **Processing:** FFmpeg + yt-dlp
- **UI Libraries:** @dnd-kit, framer-motion, lucide-react, zustand

## Prerequisites

- Node.js 18+
- Python 3.11+
- FFmpeg (installed and in PATH)

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Run server
python main.py
```

The backend will start at http://localhost:8000

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```

The frontend will start at http://localhost:5173

## Usage

1. **Add Track**: Paste a YouTube URL and click Fetch
2. **Select Range**: Drag on the waveform to select start/end times
3. **Configure**: Set fade in/out and gap after settings
4. **Add**: Click "Add to Mixtape" to add the track
5. **Reorder**: Drag tracks in the list to reorder
6. **Export**: Click Export to download as MP3 or MP4

## Project Structure

```
CassetteDub/
├── backend/
│   ├── api/routes/       # API endpoints
│   ├── database/         # SQLite models
│   ├── models/           # Pydantic schemas
│   ├── services/         # yt-dlp & FFmpeg wrappers
│   └── main.py          # FastAPI app
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── services/     # API client
│   │   ├── stores/       # Zustand store
│   │   └── types/        # TypeScript types
│   └── package.json
└── README.md
```

## License

MIT
