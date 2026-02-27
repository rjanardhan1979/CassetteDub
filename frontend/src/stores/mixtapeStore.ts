import { create } from 'zustand';
import type { Track, Mixtape, VideoInfo } from '../types';
import * as api from '../services/api';

interface MixtapeState {
  // Current mixtape
  currentMixtape: Mixtape | null;
  tracks: Track[];

  // Current video being edited
  currentVideo: VideoInfo | null;
  waveformData: number[] | null;
  selectedRange: { start: number; end: number } | null;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  setCurrentVideo: (video: VideoInfo | null) => void;
  setWaveformData: (data: number[] | null) => void;
  setSelectedRange: (range: { start: number; end: number } | null) => void;

  createNewMixtape: (name?: string) => Promise<void>;
  loadMixtape: (id: string) => Promise<void>;
  updateMixtapeName: (name: string) => Promise<void>;
  updateMixtapeFormat: (format: 'mp3' | 'mp4') => Promise<void>;

  addTrack: (track: Omit<Track, 'id' | 'mixtape_id' | 'position'>) => Promise<void>;
  updateTrack: (trackId: string, data: Partial<Track>) => Promise<void>;
  deleteTrack: (trackId: string) => Promise<void>;
  reorderTracks: (trackIds: string[]) => Promise<void>;

  clearError: () => void;
  reset: () => void;
}

export const useMixtapeStore = create<MixtapeState>((set, get) => ({
  currentMixtape: null,
  tracks: [],
  currentVideo: null,
  waveformData: null,
  selectedRange: null,
  isLoading: false,
  error: null,

  setCurrentVideo: (video) => set({ currentVideo: video }),
  setWaveformData: (data) => set({ waveformData: data }),
  setSelectedRange: (range) => set({ selectedRange: range }),

  createNewMixtape: async (name = 'Untitled Mixtape') => {
    set({ isLoading: true, error: null });
    try {
      const mixtape = await api.createMixtape(name);
      set({ currentMixtape: mixtape, tracks: [], isLoading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to create mixtape', isLoading: false });
    }
  },

  loadMixtape: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const mixtape = await api.getMixtape(id);
      set({ currentMixtape: mixtape, tracks: mixtape.tracks, isLoading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load mixtape', isLoading: false });
    }
  },

  updateMixtapeName: async (name) => {
    const { currentMixtape } = get();
    if (!currentMixtape) return;

    try {
      const updated = await api.updateMixtape(currentMixtape.id, { name });
      set({ currentMixtape: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update mixtape' });
    }
  },

  updateMixtapeFormat: async (format) => {
    const { currentMixtape } = get();
    if (!currentMixtape) return;

    try {
      const updated = await api.updateMixtape(currentMixtape.id, { output_format: format });
      set({ currentMixtape: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update format' });
    }
  },

  addTrack: async (trackData) => {
    const { currentMixtape, tracks } = get();
    if (!currentMixtape) return;

    set({ isLoading: true, error: null });
    try {
      const newTrack = await api.addTrack(currentMixtape.id, {
        youtube_url: trackData.youtube_url,
        video_title: trackData.video_title,
        thumbnail_url: trackData.thumbnail_url,
        start_time: trackData.start_time,
        end_time: trackData.end_time,
        gap_after: trackData.gap_after,
        fade_in: trackData.fade_in,
        fade_out: trackData.fade_out,
        crossfade: trackData.crossfade,
      });
      set({ tracks: [...tracks, newTrack], isLoading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to add track', isLoading: false });
    }
  },

  updateTrack: async (trackId, data) => {
    const { tracks } = get();

    try {
      const updated = await api.updateTrack(trackId, data);
      set({ tracks: tracks.map(t => t.id === trackId ? updated : t) });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update track' });
    }
  },

  deleteTrack: async (trackId) => {
    const { tracks } = get();

    try {
      await api.deleteTrack(trackId);
      set({ tracks: tracks.filter(t => t.id !== trackId) });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete track' });
    }
  },

  reorderTracks: async (trackIds) => {
    const { currentMixtape, tracks } = get();
    if (!currentMixtape) return;

    // Optimistically update
    const reordered = trackIds.map((id, index) => {
      const track = tracks.find(t => t.id === id)!;
      return { ...track, position: index };
    });
    set({ tracks: reordered });

    try {
      await api.reorderTracks(currentMixtape.id, trackIds);
    } catch (err) {
      // Revert on error
      set({ tracks, error: err instanceof Error ? err.message : 'Failed to reorder tracks' });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set({
    currentMixtape: null,
    tracks: [],
    currentVideo: null,
    waveformData: null,
    selectedRange: null,
    isLoading: false,
    error: null,
  }),
}));
