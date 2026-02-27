import axios from 'axios';
import type { VideoInfo, Track, TrackCreate, TrackUpdate, Mixtape, MixtapeListItem, ExportStatus, WaveformData } from '../types';

const api = axios.create({
  baseURL: '/api',
});

// YouTube operations
export async function fetchVideoInfo(url: string): Promise<VideoInfo> {
  const response = await api.get<VideoInfo>('/youtube/info', { params: { url } });
  return response.data;
}

export async function fetchWaveform(url: string, points: number = 1000): Promise<WaveformData> {
  const response = await api.get<WaveformData>('/youtube/waveform', { params: { url, points } });
  return response.data;
}

export async function generatePreview(url: string, startTime: number, endTime?: number): Promise<Blob> {
  const response = await api.post('/youtube/preview',
    { url, start_time: startTime, end_time: endTime },
    { responseType: 'blob' }
  );
  return response.data;
}

// Mixtape operations
export async function listMixtapes(): Promise<MixtapeListItem[]> {
  const response = await api.get<MixtapeListItem[]>('/mixtapes');
  return response.data;
}

export async function createMixtape(name: string = 'Untitled Mixtape', outputFormat: string = 'mp3'): Promise<Mixtape> {
  const response = await api.post<Mixtape>('/mixtapes', { name, output_format: outputFormat });
  return response.data;
}

export async function getMixtape(id: string): Promise<Mixtape> {
  const response = await api.get<Mixtape>(`/mixtapes/${id}`);
  return response.data;
}

export async function updateMixtape(id: string, data: { name?: string; output_format?: string }): Promise<Mixtape> {
  const response = await api.put<Mixtape>(`/mixtapes/${id}`, data);
  return response.data;
}

export async function deleteMixtape(id: string): Promise<void> {
  await api.delete(`/mixtapes/${id}`);
}

// Track operations
export async function addTrack(mixtapeId: string, track: TrackCreate): Promise<Track> {
  const response = await api.post<Track>(`/mixtapes/${mixtapeId}/tracks`, track);
  return response.data;
}

export async function updateTrack(trackId: string, data: TrackUpdate): Promise<Track> {
  const response = await api.put<Track>(`/tracks/${trackId}`, data);
  return response.data;
}

export async function deleteTrack(trackId: string): Promise<void> {
  await api.delete(`/tracks/${trackId}`);
}

export async function reorderTracks(mixtapeId: string, trackIds: string[]): Promise<void> {
  await api.put(`/mixtapes/${mixtapeId}/reorder`, { track_ids: trackIds });
}

// Export operations
export async function exportSingle(
  url: string,
  startTime: number,
  endTime?: number,
  format: string = 'mp3',
  fadeIn: number = 0,
  fadeOut: number = 0
): Promise<ExportStatus> {
  const response = await api.post<ExportStatus>('/export/single', {
    url,
    start_time: startTime,
    end_time: endTime,
    format,
    fade_in: fadeIn,
    fade_out: fadeOut,
  });
  return response.data;
}

export async function exportMixtape(mixtapeId: string, format: string = 'mp3'): Promise<ExportStatus> {
  const response = await api.post<ExportStatus>(`/export/mixtape/${mixtapeId}`, { format });
  return response.data;
}

export async function getExportStatus(jobId: string): Promise<ExportStatus> {
  const response = await api.get<ExportStatus>(`/export/status/${jobId}`);
  return response.data;
}

export function getDownloadUrl(jobId: string): string {
  return `/api/export/download/${jobId}`;
}
