import { useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { motion, AnimatePresence } from 'framer-motion';
import { useMixtapeStore } from '../../stores/mixtapeStore';
import { TrackItem } from './TrackItem';

export function TrackList() {
  const { tracks, reorderTracks, currentMixtape } = useMixtapeStore();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const trackIds = useMemo(() => tracks.map(t => t.id), [tracks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tracks.findIndex(t => t.id === active.id);
      const newIndex = tracks.findIndex(t => t.id === over.id);
      const newOrder = arrayMove(trackIds, oldIndex, newIndex);
      reorderTracks(newOrder);
    }
  };

  const totalDuration = useMemo(() => {
    return tracks.reduce((total, track) => {
      const trackDuration = (track.end_time || 0) - track.start_time;
      const gap = track.gap_after || 0;
      return total + trackDuration + gap;
    }, 0);
  }, [tracks]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!currentMixtape) {
    return (
      <div className="p-8 bg-surface rounded-lg border border-border text-center">
        <p className="text-text-secondary">Create or load a mixtape to get started</p>
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="p-8 bg-surface rounded-lg border border-border text-center">
        <p className="text-text-secondary">No tracks yet. Add videos from YouTube to build your mixtape.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Tracks ({tracks.length})</h2>
        <span className="text-text-secondary text-sm">Total: {formatDuration(totalDuration)}</span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={trackIds} strategy={verticalListSortingStrategy}>
          <AnimatePresence>
            <div className="space-y-2">
              {tracks.map((track, index) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <TrackItem track={track} index={index} />
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        </SortableContext>
      </DndContext>
    </div>
  );
}
