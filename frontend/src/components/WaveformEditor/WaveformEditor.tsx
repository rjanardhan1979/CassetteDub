import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Plus, Volume2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMixtapeStore } from '../../stores/mixtapeStore';
import { generatePreview } from '../../services/api';

export function WaveformEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [isDragging, setIsDragging] = useState<'start' | 'end' | 'region' | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [gapAfter, setGapAfter] = useState(0);

  const {
    currentVideo,
    waveformData,
    selectedRange,
    setSelectedRange,
    currentMixtape,
    addTrack,
  } = useMixtapeStore();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const parseTime = (timeStr: string): number => {
    const parts = timeStr.split(':');
    if (parts.length === 2) {
      const [mins, secs] = parts;
      return parseInt(mins) * 60 + parseFloat(secs);
    }
    return parseFloat(timeStr) || 0;
  };

  // Draw waveform
  useEffect(() => {
    if (!canvasRef.current || !waveformData || !currentVideo) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const barWidth = width / waveformData.length;
    const centerY = height / 2;

    // Clear canvas
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);

    // Draw selected region background
    if (selectedRange) {
      const startX = (selectedRange.start / currentVideo.duration) * width;
      const endX = (selectedRange.end / currentVideo.duration) * width;
      ctx.fillStyle = 'rgba(139, 92, 246, 0.2)';
      ctx.fillRect(startX, 0, endX - startX, height);
    }

    // Draw waveform bars
    waveformData.forEach((value, i) => {
      const x = i * barWidth;
      const barHeight = value * centerY * 0.9;

      // Check if bar is in selected region
      const time = (i / waveformData.length) * currentVideo.duration;
      const isSelected = selectedRange && time >= selectedRange.start && time <= selectedRange.end;

      ctx.fillStyle = isSelected ? '#8b5cf6' : '#4a4a4a';

      // Draw mirrored bars
      ctx.fillRect(x, centerY - barHeight, barWidth - 1, barHeight);
      ctx.fillRect(x, centerY, barWidth - 1, barHeight);
    });

    // Draw selection handles
    if (selectedRange) {
      const startX = (selectedRange.start / currentVideo.duration) * width;
      const endX = (selectedRange.end / currentVideo.duration) * width;

      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(startX - 2, 0, 4, height);
      ctx.fillRect(endX - 2, 0, 4, height);

      // Handle circles
      ctx.beginPath();
      ctx.arc(startX, centerY, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(endX, centerY, 8, 0, Math.PI * 2);
      ctx.fill();
    }

  }, [waveformData, selectedRange, currentVideo]);

  // Mouse handlers for waveform selection
  const getTimeFromX = useCallback((clientX: number) => {
    if (!containerRef.current || !currentVideo) return 0;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    return ratio * currentVideo.duration;
  }, [currentVideo]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!selectedRange || !currentVideo) return;

    const time = getTimeFromX(e.clientX);
    const threshold = currentVideo.duration * 0.02; // 2% of duration

    if (Math.abs(time - selectedRange.start) < threshold) {
      setIsDragging('start');
    } else if (Math.abs(time - selectedRange.end) < threshold) {
      setIsDragging('end');
    } else if (time > selectedRange.start && time < selectedRange.end) {
      setIsDragging('region');
      setDragStartX(time - selectedRange.start);
    }
  }, [selectedRange, currentVideo, getTimeFromX]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !selectedRange || !currentVideo) return;

    const time = getTimeFromX(e.clientX);

    if (isDragging === 'start') {
      setSelectedRange({ start: Math.min(time, selectedRange.end - 1), end: selectedRange.end });
    } else if (isDragging === 'end') {
      setSelectedRange({ start: selectedRange.start, end: Math.max(time, selectedRange.start + 1) });
    } else if (isDragging === 'region') {
      const duration = selectedRange.end - selectedRange.start;
      let newStart = time - dragStartX;
      newStart = Math.max(0, Math.min(newStart, currentVideo.duration - duration));
      setSelectedRange({ start: newStart, end: newStart + duration });
    }
  }, [isDragging, selectedRange, currentVideo, getTimeFromX, setSelectedRange, dragStartX]);

  const handleMouseUp = () => {
    setIsDragging(null);
  };

  // Preview playback
  const handlePreview = async () => {
    if (!currentVideo || !selectedRange || previewLoading) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    setPreviewLoading(true);
    try {
      const blob = await generatePreview(currentVideo.url, selectedRange.start, selectedRange.end);
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => setIsPlaying(false);
      audio.onpause = () => setIsPlaying(false);

      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      console.error('Preview failed:', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Add to mixtape
  const handleAddToMixtape = async () => {
    if (!currentVideo || !selectedRange || !currentMixtape) return;

    await addTrack({
      youtube_url: currentVideo.url,
      video_title: currentVideo.title,
      thumbnail_url: currentVideo.thumbnail_url,
      start_time: selectedRange.start,
      end_time: selectedRange.end,
      gap_after: gapAfter,
      fade_in: fadeIn,
      fade_out: fadeOut,
      crossfade: false,
    });
  };

  if (!currentVideo || !waveformData) {
    return null;
  }

  const snippetDuration = selectedRange ? selectedRange.end - selectedRange.start : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 p-4 bg-surface rounded-lg border border-border"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Select Time Range</h3>
        <div className="flex items-center gap-2 text-text-secondary text-sm">
          <Volume2 className="w-4 h-4" />
          <span>Snippet: {formatTime(snippetDuration)}</span>
        </div>
      </div>

      {/* Waveform Canvas */}
      <div
        ref={containerRef}
        className="relative cursor-ew-resize"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-32 rounded"
        />
      </div>

      {/* Time inputs */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1">Start Time</label>
          <input
            type="text"
            value={selectedRange ? formatTime(selectedRange.start) : '0:00.00'}
            onChange={(e) => {
              const time = parseTime(e.target.value);
              if (selectedRange && time < selectedRange.end) {
                setSelectedRange({ start: time, end: selectedRange.end });
              }
            }}
            className="w-full px-3 py-2 bg-background border border-border rounded text-center font-mono"
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">End Time</label>
          <input
            type="text"
            value={selectedRange ? formatTime(selectedRange.end) : formatTime(currentVideo.duration)}
            onChange={(e) => {
              const time = parseTime(e.target.value);
              if (selectedRange && time > selectedRange.start) {
                setSelectedRange({ start: selectedRange.start, end: Math.min(time, currentVideo.duration) });
              }
            }}
            className="w-full px-3 py-2 bg-background border border-border rounded text-center font-mono"
          />
        </div>
      </div>

      {/* Fade and gap controls */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1">Fade In (sec)</label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={fadeIn}
            onChange={(e) => setFadeIn(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-background border border-border rounded text-center"
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Fade Out (sec)</label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={fadeOut}
            onChange={(e) => setFadeOut(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-background border border-border rounded text-center"
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Gap After (sec)</label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={gapAfter}
            onChange={(e) => setGapAfter(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-background border border-border rounded text-center"
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={handlePreview}
          disabled={previewLoading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-border hover:bg-border/80 rounded-lg transition-colors"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          {previewLoading ? 'Loading...' : isPlaying ? 'Stop' : 'Preview'}
        </button>
        <button
          onClick={handleAddToMixtape}
          disabled={!currentMixtape}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover disabled:opacity-50 rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add to Mixtape
        </button>
      </div>
    </motion.div>
  );
}
