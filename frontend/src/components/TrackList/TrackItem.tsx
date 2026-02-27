import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2, Edit2, Check, X } from 'lucide-react';
import type { Track } from '../../types';
import { useMixtapeStore } from '../../stores/mixtapeStore';

interface TrackItemProps {
  track: Track;
  index: number;
}

export function TrackItem({ track, index }: TrackItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValues, setEditValues] = useState({
    start_time: track.start_time,
    end_time: track.end_time,
    fade_in: track.fade_in,
    fade_out: track.fade_out,
    gap_after: track.gap_after,
  });

  const { updateTrack, deleteTrack } = useMixtapeStore();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: track.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const duration = (track.end_time || 0) - track.start_time;

  const handleSave = async () => {
    await updateTrack(track.id, editValues);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValues({
      start_time: track.start_time,
      end_time: track.end_time,
      fade_in: track.fade_in,
      fade_out: track.fade_out,
      gap_after: track.gap_after,
    });
    setIsEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border hover:border-accent/50 transition-colors"
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        className="touch-none p-1 text-text-secondary hover:text-text-primary cursor-grab"
      >
        <GripVertical className="w-5 h-5" />
      </button>

      {/* Track number */}
      <span className="w-6 text-center text-text-secondary font-mono text-sm">
        {index + 1}
      </span>

      {/* Thumbnail */}
      {track.thumbnail_url ? (
        <img
          src={track.thumbnail_url}
          alt=""
          className="w-16 h-10 object-cover rounded flex-shrink-0"
        />
      ) : (
        <div className="w-16 h-10 bg-border rounded flex-shrink-0" />
      )}

      {/* Track info */}
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate text-sm">{track.video_title || 'Untitled'}</p>
        {isEditing ? (
          <div className="grid grid-cols-5 gap-2 mt-2">
            <div>
              <label className="text-xs text-text-secondary">Start</label>
              <input
                type="number"
                step="0.1"
                value={editValues.start_time}
                onChange={(e) => setEditValues({ ...editValues, start_time: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 bg-background border border-border rounded text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary">End</label>
              <input
                type="number"
                step="0.1"
                value={editValues.end_time || 0}
                onChange={(e) => setEditValues({ ...editValues, end_time: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 bg-background border border-border rounded text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary">Fade In</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={editValues.fade_in}
                onChange={(e) => setEditValues({ ...editValues, fade_in: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 bg-background border border-border rounded text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary">Fade Out</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={editValues.fade_out}
                onChange={(e) => setEditValues({ ...editValues, fade_out: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 bg-background border border-border rounded text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary">Gap</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={editValues.gap_after}
                onChange={(e) => setEditValues({ ...editValues, gap_after: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 bg-background border border-border rounded text-xs"
              />
            </div>
          </div>
        ) : (
          <p className="text-text-secondary text-xs mt-0.5">
            {formatTime(track.start_time)} - {formatTime(track.end_time || 0)} ({formatTime(duration)})
            {track.fade_in > 0 && ` • In: ${track.fade_in}s`}
            {track.fade_out > 0 && ` • Out: ${track.fade_out}s`}
            {track.gap_after > 0 && ` • Gap: ${track.gap_after}s`}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        {isEditing ? (
          <>
            <button
              onClick={handleSave}
              className="p-2 text-success hover:bg-success/10 rounded transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={handleCancel}
              className="p-2 text-text-secondary hover:text-text-primary hover:bg-border/50 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setIsEditing(true)}
              className="p-2 text-text-secondary hover:text-text-primary hover:bg-border/50 rounded transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => deleteTrack(track.id)}
              className="p-2 text-text-secondary hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
