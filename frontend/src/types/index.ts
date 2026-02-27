export interface VideoInfo {
  url: string;
  title: string;
  duration: number;
  thumbnail_url: string | null;
}

export interface Track {
  id: string;
  mixtape_id: string;
  position: number;
  youtube_url: string;
  video_title: string | null;
  thumbnail_url: string | null;
  start_time: number;
  end_time: number | null;
  gap_after: number;
  fade_in: number;
  fade_out: number;
  crossfade: boolean;
}

export interface TrackCreate {
  youtube_url: string;
  video_title?: string | null;
  thumbnail_url?: string | null;
  start_time?: number;
  end_time?: number | null;
  gap_after?: number;
  fade_in?: number;
  fade_out?: number;
  crossfade?: boolean;
}

export interface TrackUpdate {
  youtube_url?: string;
  video_title?: string | null;
  thumbnail_url?: string | null;
  start_time?: number;
  end_time?: number | null;
  gap_after?: number;
  fade_in?: number;
  fade_out?: number;
  crossfade?: boolean;
}

export interface Mixtape {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  output_format: 'mp3' | 'mp4';
  tracks: Track[];
}

export interface MixtapeListItem {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  output_format: string;
  track_count: number;
}

export interface ExportStatus {
  job_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  download_url: string | null;
  error: string | null;
}

export interface WaveformData {
  waveform: number[];
}
