import { useState, useEffect } from 'react';
import { Download, AlertCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Layout } from './components/Layout';
import { YouTubeInput } from './components/YouTubeInput';
import { WaveformEditor } from './components/WaveformEditor';
import { TrackList } from './components/TrackList';
import { ExportModal } from './components/ExportModal';
import { MixtapeManager } from './components/MixtapeManager';
import { useMixtapeStore } from './stores/mixtapeStore';

function App() {
  const [showExportModal, setShowExportModal] = useState(false);
  const { error, clearError, currentMixtape, tracks, createNewMixtape } = useMixtapeStore();

  // Auto-create a new mixtape on first load if none exists
  useEffect(() => {
    if (!currentMixtape) {
      createNewMixtape('My Mixtape');
    }
  }, []);

  return (
    <Layout>
      {/* Error toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg shadow-lg"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
            <button onClick={clearError} className="p-1 hover:bg-red-500/20 rounded">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Header actions */}
        <div className="flex items-center justify-between">
          <MixtapeManager />

          <button
            onClick={() => setShowExportModal(true)}
            disabled={!currentMixtape || tracks.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-success hover:bg-success/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Mixtape
          </button>
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left side: Input and editor */}
          <div className="space-y-6">
            <section>
              <h2 className="text-lg font-medium mb-4">Add Track</h2>
              <YouTubeInput />
            </section>

            <WaveformEditor />
          </div>

          {/* Right side: Track list */}
          <div>
            <TrackList />
          </div>
        </div>

        {/* Instructions */}
        {tracks.length === 0 && currentMixtape && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 text-text-secondary"
          >
            <h3 className="text-xl font-medium mb-2">Get Started</h3>
            <ol className="space-y-2 max-w-md mx-auto text-left">
              <li>1. Paste a YouTube URL and click Fetch</li>
              <li>2. Drag on the waveform to select a time range</li>
              <li>3. Adjust fade in/out and gap settings</li>
              <li>4. Click "Add to Mixtape" to add the snippet</li>
              <li>5. Repeat to add more tracks</li>
              <li>6. Drag tracks to reorder them</li>
              <li>7. Export your mixtape as MP3 or MP4</li>
            </ol>
          </motion.div>
        )}
      </div>

      {/* Export Modal */}
      <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} />
    </Layout>
  );
}

export default App;
