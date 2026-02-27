import { useState, useEffect } from 'react';
import { X, Download, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMixtapeStore } from '../../stores/mixtapeStore';
import { exportMixtape, getExportStatus, getDownloadUrl } from '../../services/api';
import type { ExportStatus } from '../../types';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<'mp3' | 'mp4'>('mp3');
  const [exportStatus, setExportStatus] = useState<ExportStatus | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const { currentMixtape, tracks, updateMixtapeName } = useMixtapeStore();
  const [mixtapeName, setMixtapeName] = useState(currentMixtape?.name || 'Untitled Mixtape');

  useEffect(() => {
    if (currentMixtape) {
      setMixtapeName(currentMixtape.name);
    }
  }, [currentMixtape]);

  useEffect(() => {
    if (!exportStatus || exportStatus.status === 'completed' || exportStatus.status === 'failed') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const status = await getExportStatus(exportStatus.job_id);
        setExportStatus(status);

        if (status.status === 'completed' || status.status === 'failed') {
          setIsExporting(false);
        }
      } catch (err) {
        console.error('Failed to get export status:', err);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [exportStatus]);

  const handleExport = async () => {
    if (!currentMixtape || tracks.length === 0) return;

    // Update mixtape name if changed
    if (mixtapeName !== currentMixtape.name) {
      await updateMixtapeName(mixtapeName);
    }

    setIsExporting(true);
    try {
      const status = await exportMixtape(currentMixtape.id, format);
      setExportStatus(status);
    } catch (err) {
      console.error('Export failed:', err);
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (exportStatus?.status === 'completed') {
      window.open(getDownloadUrl(exportStatus.job_id), '_blank');
    }
  };

  const handleClose = () => {
    setExportStatus(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-surface rounded-xl border border-border w-full max-w-md"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold">Export Mixtape</h2>
            <button
              onClick={handleClose}
              className="p-1 text-text-secondary hover:text-text-primary rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            {/* Mixtape name */}
            <div>
              <label className="block text-sm text-text-secondary mb-2">Mixtape Name</label>
              <input
                type="text"
                value={mixtapeName}
                onChange={(e) => setMixtapeName(e.target.value)}
                disabled={isExporting || exportStatus?.status === 'completed'}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg disabled:opacity-50"
              />
            </div>

            {/* Format selection */}
            <div>
              <label className="block text-sm text-text-secondary mb-2">Output Format</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setFormat('mp3')}
                  disabled={isExporting}
                  className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                    format === 'mp3'
                      ? 'bg-accent text-white border-accent'
                      : 'bg-background border-border hover:border-accent/50'
                  } disabled:opacity-50`}
                >
                  MP3 (Audio)
                </button>
                <button
                  onClick={() => setFormat('mp4')}
                  disabled={isExporting}
                  className={`flex-1 py-2 px-4 rounded-lg border transition-colors ${
                    format === 'mp4'
                      ? 'bg-accent text-white border-accent'
                      : 'bg-background border-border hover:border-accent/50'
                  } disabled:opacity-50`}
                >
                  MP4 (Video)
                </button>
              </div>
            </div>

            {/* Track count */}
            <p className="text-sm text-text-secondary">
              {tracks.length} track{tracks.length !== 1 ? 's' : ''} will be exported
            </p>

            {/* Export status */}
            {exportStatus && (
              <div className="space-y-2">
                {exportStatus.status === 'processing' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-accent" />
                      <span className="text-sm">Processing...</span>
                    </div>
                    <div className="w-full h-2 bg-background rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent transition-all duration-300"
                        style={{ width: `${exportStatus.progress * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-text-secondary text-right">
                      {Math.round(exportStatus.progress * 100)}%
                    </p>
                  </div>
                )}

                {exportStatus.status === 'completed' && (
                  <div className="flex items-center gap-2 text-success">
                    <CheckCircle className="w-5 h-5" />
                    <span>Export complete!</span>
                  </div>
                )}

                {exportStatus.status === 'failed' && (
                  <div className="flex items-center gap-2 text-red-400">
                    <AlertCircle className="w-5 h-5" />
                    <span>{exportStatus.error || 'Export failed'}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 p-4 border-t border-border">
            <button
              onClick={handleClose}
              className="flex-1 py-2 px-4 bg-background border border-border rounded-lg hover:bg-border/50 transition-colors"
            >
              Close
            </button>
            {exportStatus?.status === 'completed' ? (
              <button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-success hover:bg-success/90 rounded-lg transition-colors"
              >
                <Download className="w-5 h-5" />
                Download
              </button>
            ) : (
              <button
                onClick={handleExport}
                disabled={isExporting || tracks.length === 0}
                className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 rounded-lg transition-colors"
              >
                {isExporting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Download className="w-5 h-5" />
                )}
                {isExporting ? 'Exporting...' : 'Export'}
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
