import React, { useState } from 'react';
import { 
  History, DownloadCloud, Eye, EyeOff, Trash2, CheckCircle2, 
  AlertTriangle, ArrowLeftRight, FileCode, Archive, Shield, Search,
  Calendar, Layers, Clock, Info, RefreshCw, ChevronDown, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RestorePoint } from '../types';

interface RestoreViewProps {
  backups: RestorePoint[];
  onRestore: (backupId: string, option: 'overwrite' | 'clean' | 'skip') => Promise<void>;
  onDeleteBackup: (backupId: string) => Promise<void>;
  loading: boolean;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function RestoreView({
  backups,
  onRestore,
  onDeleteBackup,
  loading,
  isDark,
  onShowToast
}: RestoreViewProps) {
  const [expandedBackup, setExpandedBackup] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<RestorePoint | null>(null);
  const [restoreMode, setRestoreMode] = useState<'overwrite' | 'clean' | 'skip'>('overwrite');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Simulated restore progress
  const [isRestoringProgress, setIsRestoringProgress] = useState<boolean>(false);
  const [restoreProgressVal, setRestoreProgressVal] = useState<number>(0);
  const [restoringFileName, setRestoringFileName] = useState<string>('');

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    
    setIsRestoringProgress(true);
    setRestoreProgressVal(0);
    const totalFiles = restoreTarget.files.length;
    
    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      const progress = Math.min(100, Math.round((currentStep / (totalFiles + 1)) * 100));
      setRestoreProgressVal(progress);
      
      if (currentStep <= totalFiles) {
        setRestoringFileName(restoreTarget.files[currentStep - 1].path);
      } else {
        setRestoringFileName('Finalizing directory structure...');
      }

      if (progress >= 100) {
        clearInterval(timer);
        setTimeout(async () => {
          setIsRestoringProgress(false);
          await onRestore(restoreTarget.id, restoreMode);
          setRestoreTarget(null);
        }, 500);
      }
    }, 400);
  };

  const filteredBackups = backups.filter(b => 
    b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.fileName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" id="restore-view">
      
      {/* Search and filters bar */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
          isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
        }`}
      >
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search restore archives..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full text-xs pl-9 pr-3 py-2 rounded-xl border focus:outline-hidden transition-all ${
              isDark 
                ? 'bg-slate-800 border-slate-700 text-slate-250 focus:border-indigo-500' 
                : 'bg-slate-50 border-slate-200 text-slate-750 focus:border-indigo-400'
            }`}
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Layers className="w-4 h-4 text-slate-500" />
          <span>Total Restore Points: <strong className="text-indigo-500">{backups.length}</strong></span>
        </div>
      </motion.div>

      {/* Progress Box for active restore action */}
      <AnimatePresence>
        {isRestoringProgress && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`p-5 rounded-2xl border overflow-hidden ${isDark ? 'bg-indigo-950/10 border-indigo-950/40' : 'bg-indigo-50/50 border-indigo-100'} shadow-xs`}
          >
            <div className="flex justify-between items-center mb-3">
              <div>
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">RECONSTRUCTING DIRECTORIES</span>
                <h4 className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-850'} flex items-center gap-2 mt-0.5`}>
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                  Extracting: <span className="text-indigo-600 dark:text-indigo-400 font-mono text-xs">{restoringFileName}</span>
                </h4>
              </div>
              <span className="text-xs font-bold font-mono text-indigo-600">{restoreProgressVal}%</span>
            </div>

            <div className="w-full bg-slate-200/50 dark:bg-slate-850 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-150"
                style={{ width: `${restoreProgressVal}%` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History List */}
      <div className="space-y-4">
        {filteredBackups.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`p-16 rounded-2xl border text-center ${
              isDark ? 'bg-[#121826] border-slate-850 text-slate-500' : 'bg-white border-slate-200 text-slate-400 shadow-xs'
            }`}
          >
            <Archive className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-3" />
            <h3 className={`font-semibold text-sm mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>No Recovery Points Detected</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Please kick off a manual backup or enable automated schedule timers to build historical archive snapshots.
            </p>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`overflow-x-auto rounded-2xl border ${isDark ? 'border-slate-850 bg-[#121826]' : 'border-slate-200/80 bg-white shadow-xs'}`}
          >
            <table className="w-full text-xs text-left">
              <thead className={`text-[10px] uppercase font-bold tracking-wider ${
                isDark ? 'bg-slate-900/60 text-slate-400 border-b border-slate-850' : 'bg-slate-50 text-slate-500 border-b border-slate-100'
              }`}>
                <tr>
                  <th className="p-4">Vault ID</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Type</th>
                  <th className="p-4 text-center">Files</th>
                  <th className="p-4">Payload Size</th>
                  <th className="p-4">Deflate Compression</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/60">
                {filteredBackups.map((bp) => {
                  const isExpanded = expandedBackup === bp.id;
                  const ratio = bp.originalSize > 0 
                    ? ((1 - bp.compressedSize / bp.originalSize) * 100).toFixed(1)
                    : '0';

                  return (
                    <React.Fragment key={bp.id}>
                      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                        <td className="p-4 font-mono font-bold text-indigo-500">
                          {bp.id}
                        </td>
                        <td className="p-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                          {new Date(bp.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            bp.scheduleType.startsWith('scheduled') 
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400' 
                              : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400'
                          }`}>
                            {bp.scheduleType.startsWith('scheduled') ? 'Automated' : 'Manual'}
                          </span>
                        </td>
                        <td className="p-4 text-center font-mono font-bold dark:text-slate-300">
                          {bp.fileCount}
                        </td>
                        <td className="p-4 font-mono text-slate-600 dark:text-slate-300 font-medium">
                          {formatSize(bp.compressedSize)}
                        </td>
                        <td className="p-4">
                          {bp.compressed ? (
                            <span className="text-emerald-500 font-bold font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded-md">
                              ✓ {ratio}% saved
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">Stored Raw</span>
                          )}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setExpandedBackup(isExpanded ? null : bp.id)}
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                isExpanded 
                                  ? 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-indigo-500' 
                                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                              }`}
                              title={isExpanded ? 'Hide Files' : 'Inspect Contained Files'}
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                            
                            <button
                              onClick={() => setRestoreTarget(bp)}
                              disabled={loading}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <DownloadCloud className="w-3.5 h-3.5" />
                              Restore
                            </button>

                            <button
                              onClick={() => onDeleteBackup(bp.id)}
                              disabled={loading}
                              className="p-1.5 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 rounded-lg text-slate-400 transition-colors cursor-pointer"
                              title="Purge Archive Point"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable registry drawer details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <tr>
                            <td colSpan={7} className="p-4 bg-slate-50/50 dark:bg-[#0d121f]">
                              <motion.div 
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="p-4 rounded-xl border border-slate-150 dark:border-slate-850 bg-white dark:bg-slate-900/60 max-w-2xl"
                              >
                                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                  <FileCode className="w-3.5 h-3.5 text-indigo-500" />
                                  Contained files archived inside restore pack:
                                </h4>
                                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-2 font-mono text-[11px]">
                                  {bp.files.map((file, idx) => (
                                    <div key={idx} className="flex justify-between py-1.5 px-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-lg">
                                      <span className="text-slate-600 dark:text-slate-300 truncate" title={file.path}>{file.path}</span>
                                      <span className="text-slate-400 font-bold shrink-0">{formatSize(file.size)}</span>
                                    </div>
                                  ))}
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        )}
      </div>

      {/* Restore Mode Overlay Dialog Modal */}
      <AnimatePresence>
        {restoreTarget && !isRestoringProgress && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`rounded-2xl border shadow-2xl max-w-md w-full overflow-hidden ${
                isDark ? 'bg-[#121826] border-slate-850 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
              }`}
            >
              {/* Header */}
              <div className="p-6 pb-4 border-b border-slate-150 dark:border-slate-850 flex items-start gap-4">
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0">
                  <ArrowLeftRight className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-sm uppercase tracking-wide">Configure Extract Parameters</h3>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    Point Reference: {restoreTarget.id}
                  </p>
                </div>
              </div>

              {/* Selector Option Body */}
              <div className="p-6 space-y-3.5">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Choose how files should be extracted and written back to your virtual local workspace directory:
                </p>

                {/* Overwrite option */}
                <label className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                  restoreMode === 'overwrite' ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40'
                }`}>
                  <input
                    type="radio"
                    name="restore-mode"
                    value="overwrite"
                    checked={restoreMode === 'overwrite'}
                    onChange={() => setRestoreMode('overwrite')}
                    className="mt-1 text-indigo-600 focus:ring-indigo-500 shrink-0 cursor-pointer"
                  />
                  <div>
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">Overwrite & Merge (Standard)</span>
                    <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                      Merges archives. Overwrites existing local files if paths match, but preserves other unrelated local files.
                    </span>
                  </div>
                </label>

                {/* Clean Restore option */}
                <label className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                  restoreMode === 'clean' ? 'border-rose-500 bg-rose-500/10' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40'
                }`}>
                  <input
                    type="radio"
                    name="restore-mode"
                    value="clean"
                    checked={restoreMode === 'clean'}
                    onChange={() => setRestoreMode('clean')}
                    className="mt-1 text-rose-600 focus:ring-rose-500 shrink-0 cursor-pointer"
                  />
                  <div>
                    <span className="block text-xs font-bold flex items-center gap-1.5 text-rose-500">
                      Clean Install (Wipe & Restore) <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                      Deletes current local machine directory entirely before extracting. Perfect match of backup state.
                    </span>
                  </div>
                </label>

                {/* Skip Existing option */}
                <label className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                  restoreMode === 'skip' ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40'
                }`}>
                  <input
                    type="radio"
                    name="restore-mode"
                    value="skip"
                    checked={restoreMode === 'skip'}
                    onChange={() => setRestoreMode('skip')}
                    className="mt-1 text-indigo-600 focus:ring-indigo-500 shrink-0 cursor-pointer"
                  />
                  <div>
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">Skip Existing Files</span>
                    <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                      Extracts only files that do not exist currently on local disk. No files will be overwritten.
                    </span>
                  </div>
                </label>
              </div>

              {/* Footer buttons */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-150 dark:border-slate-850 flex justify-end gap-2.5">
                <button
                  onClick={() => setRestoreTarget(null)}
                  className={`px-4 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                    isDark ? 'bg-slate-850 border-slate-700 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-550 hover:bg-slate-50'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmRestore}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Proceed Extract
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
