import { useState, useEffect } from 'react';
import { Plus, FolderOpen, Trash2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { listMixtapes, deleteMixtape as deleteMixtapeApi } from '../../services/api';
import { useMixtapeStore } from '../../stores/mixtapeStore';
import type { MixtapeListItem } from '../../types';

export function MixtapeManager() {
  const [mixtapes, setMixtapes] = useState<MixtapeListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showList, setShowList] = useState(false);

  const { currentMixtape, createNewMixtape, loadMixtape, reset } = useMixtapeStore();

  const fetchMixtapes = async () => {
    try {
      const data = await listMixtapes();
      setMixtapes(data);
    } catch (err) {
      console.error('Failed to fetch mixtapes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMixtapes();
  }, [currentMixtape]);

  const handleNewMixtape = async () => {
    await createNewMixtape();
    setShowList(false);
  };

  const handleLoadMixtape = async (id: string) => {
    await loadMixtape(id);
    setShowList(false);
  };

  const handleDeleteMixtape = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this mixtape?')) return;

    try {
      await deleteMixtapeApi(id);
      setMixtapes(mixtapes.filter(m => m.id !== id));
      if (currentMixtape?.id === id) {
        reset();
      }
    } catch (err) {
      console.error('Failed to delete mixtape:', err);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          onClick={handleNewMixtape}
          className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Mixtape
        </button>

        <button
          onClick={() => setShowList(!showList)}
          className="flex items-center gap-2 px-4 py-2 bg-surface border border-border hover:border-accent/50 rounded-lg transition-colors"
        >
          <FolderOpen className="w-4 h-4" />
          {currentMixtape ? currentMixtape.name : 'Load Mixtape'}
        </button>
      </div>

      <AnimatePresence>
        {showList && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 mt-2 w-80 bg-surface border border-border rounded-lg shadow-xl z-50"
          >
            <div className="p-3 border-b border-border">
              <h3 className="font-medium">Saved Mixtapes</h3>
            </div>

            <div className="max-h-64 overflow-y-auto">
              {isLoading ? (
                <div className="p-4 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-accent" />
                </div>
              ) : mixtapes.length === 0 ? (
                <div className="p-4 text-center text-text-secondary text-sm">
                  No saved mixtapes
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {mixtapes.map((mixtape) => (
                    <div
                      key={mixtape.id}
                      onClick={() => handleLoadMixtape(mixtape.id)}
                      className={`flex items-center justify-between p-2 rounded hover:bg-border/50 cursor-pointer transition-colors ${
                        currentMixtape?.id === mixtape.id ? 'bg-accent/20' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{mixtape.name}</p>
                        <p className="text-xs text-text-secondary">
                          {mixtape.track_count} track{mixtape.track_count !== 1 ? 's' : ''} • {formatDate(mixtape.updated_at)}
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteMixtape(mixtape.id, e)}
                        className="p-1 text-text-secondary hover:text-red-400 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Click outside to close */}
      {showList && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowList(false)}
        />
      )}
    </div>
  );
}
