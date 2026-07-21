import React, { useState } from 'react';
import { 
  Cloud, HardDrive, RefreshCw, Clock, ShieldCheck, CheckCircle2, AlertTriangle, 
  ArrowRight, FileArchive, Zap, Database, ExternalLink, ShieldAlert, Wifi, Play
} from 'lucide-react';
import { motion } from 'motion/react';
import { ServerState } from '../types';

interface DashboardViewProps {
  state: ServerState;
  countdown: number | null;
  loading: boolean;
  onManualBackup: () => void;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
  activeBackupProgress: number | null;
  activeBackupFile: string | null;
  onStartSimulation: () => void;
  simulating: boolean;
}

export function DashboardView({
  state,
  countdown,
  loading,
  onManualBackup,
  isDark,
  onShowToast,
  activeBackupProgress,
  activeBackupFile,
  onStartSimulation,
  simulating
}: DashboardViewProps) {
  const [cloudProvider, setCloudProvider] = useState<'aws' | 'gcp' | 'dropbox' | 'azure'>('aws');
  
  // Storage variables
  const storageLimit = 10 * 1024 * 1024; // 10 MB limit representation
  const localFileCount = state.localFiles.length;
  const backupCount = state.backups.length;
  const backupTotalSize = state.backups.reduce((sum, b) => sum + b.compressedSize, 0);
  const originalTotalSize = state.backups.reduce((sum, b) => sum + b.originalSize, 0);
  
  const savedBytes = originalTotalSize - backupTotalSize;
  const savedRatio = originalTotalSize > 0 ? ((savedBytes / originalTotalSize) * 100).toFixed(1) : '0';
  
  // Format sizes
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const percentUsed = Math.min(100, Math.max(0, (backupTotalSize / storageLimit) * 100));

  // Failed count (demo metrics)
  const failedCount = state.logs.filter(l => l.level === 'error').length;

  // Stagger animation helpers for a premium designer finish
  const cardContainerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const cardItemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 25 } }
  };

  return (
    <div className="space-y-6" id="dashboard-view">
      
      {/* Active Live Upload Progress Card */}
      {activeBackupProgress !== null && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className={`p-6 rounded-2xl border shadow-lg ${
            isDark 
              ? 'bg-[#121826] border-indigo-500/20 shadow-indigo-950/10' 
              : 'bg-indigo-50/70 border-indigo-100 shadow-indigo-100/15'
          }`}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                isDark ? 'text-indigo-400' : 'text-indigo-600'
              }`}>
                Backup pipeline active
              </span>
              <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'} mt-0.5 flex items-center gap-2`}>
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
                Compressing & Streaming: <span className="font-mono text-xs">{activeBackupFile || 'backup_payload.zip'}</span>
              </h4>
            </div>
            <div className="text-right">
              <span className={`font-mono text-base font-black ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                {activeBackupProgress}%
              </span>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Deflating Level-9 | 4.8 MB/s</p>
            </div>
          </div>
          <div className="w-full bg-slate-200/50 dark:bg-slate-800/80 rounded-full h-2.5 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full rounded-full transition-all duration-150 ease-out"
              style={{ width: `${activeBackupProgress}%` }}
            />
          </div>
        </motion.div>
      )}

      {/* Analytics Cards Grid */}
      <motion.div 
        variants={cardContainerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {/* Total Backups Card */}
        <motion.div 
          variants={cardItemVariants}
          className={`p-5 rounded-2xl border transition-all hover:translate-y-[-2px] ${
            isDark 
              ? 'bg-[#121826] border-slate-850 hover:border-slate-750' 
              : 'bg-white border-slate-200/80 shadow-xs hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Storage Retained</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-50/50 text-indigo-600'}`}>
              <Cloud className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'} tracking-tight`}>
              {backupCount} <span className="text-xs font-semibold text-slate-400 font-sans">snapshots</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1.5 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Verifiable recovery points
            </p>
          </div>
        </motion.div>

        {/* Sync Status Card */}
        <motion.div 
          variants={cardItemVariants}
          className={`p-5 rounded-2xl border transition-all hover:translate-y-[-2px] ${
            isDark 
              ? 'bg-[#121826] border-slate-850 hover:border-slate-750' 
              : 'bg-white border-slate-200/80 shadow-xs hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sync Status</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-slate-800 text-emerald-400' : 'bg-emerald-50/50 text-emerald-600'}`}>
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black text-emerald-500 tracking-tight flex items-center gap-1">
              ✓ Active
            </h3>
            <p className="text-[10px] text-slate-400 mt-1.5 font-medium truncate">
              Last backup: {state.backups.length > 0 ? new Date(state.backups[0].timestamp).toLocaleTimeString() : 'No backup yet'}
            </p>
          </div>
        </motion.div>

        {/* Failed Checks Card */}
        <motion.div 
          variants={cardItemVariants}
          className={`p-5 rounded-2xl border transition-all hover:translate-y-[-2px] ${
            isDark 
              ? 'bg-[#121826] border-slate-850 hover:border-slate-750' 
              : 'bg-white border-slate-200/80 shadow-xs hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Failed Checks</span>
            <div className={`p-2 rounded-xl ${failedCount > 0 ? 'bg-rose-50 text-rose-600' : (isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100/55 text-slate-500')}`}>
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-black tracking-tight ${failedCount > 0 ? 'text-rose-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
              {failedCount}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
              {failedCount === 0 ? 'Fully compliant data nodes' : 'Attention required in events'}
            </p>
          </div>
        </motion.div>

        {/* Auto Scheduler Card */}
        <motion.div 
          variants={cardItemVariants}
          className={`p-5 rounded-2xl border transition-all hover:translate-y-[-2px] ${
            isDark 
              ? 'bg-[#121826] border-slate-850 hover:border-slate-750' 
              : 'bg-white border-slate-200/80 shadow-xs hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cron Schedule</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-slate-800 text-amber-400' : 'bg-amber-50/50 text-amber-600'}`}>
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'} truncate`}>
              {state.config.schedule === 'manual' ? 'Manual Only' : (countdown !== null ? `${countdown}s` : 'Polling')}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1.5 font-medium truncate">
              Routine: <strong className="text-indigo-500 font-semibold">{state.config.schedule.toUpperCase()}</strong>
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Main Stats Block Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cloud Storage Limit and Provider */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-5 sm:p-6 rounded-2xl border flex flex-col justify-between ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`font-bold text-xs tracking-wider uppercase ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                Cloud Vault Allocation
              </h3>
              <select
                value={cloudProvider}
                onChange={(e) => {
                  setCloudProvider(e.target.value as any);
                  onShowToast(`Active cloud tunnel mapped to: ${e.target.value.toUpperCase()}`, 'info');
                }}
                className={`text-[10px] font-bold py-1.5 px-3 rounded-lg border focus:outline-hidden transition-colors ${
                  isDark 
                    ? 'bg-slate-800 border-slate-700 text-slate-300 focus:border-indigo-500' 
                    : 'bg-slate-100/60 border-slate-200 text-slate-600 focus:border-indigo-500'
                }`}
              >
                <option value="aws">AWS S3 Tunnel</option>
                <option value="gcp">Google Cloud bucket</option>
                <option value="dropbox">Dropbox API Mesh</option>
                <option value="azure">Azure Blob Vault</option>
              </select>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-end text-[10px] mb-1.5 font-mono">
                  <span className="text-slate-400">Vault Capacity Rate</span>
                  <span className={`font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{percentUsed.toFixed(2)}%</span>
                </div>
                <div className="w-full bg-slate-150 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percentUsed}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono py-1">
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900/40 border-slate-850' : 'bg-slate-50 border-slate-100'}`}>
                  <span className="text-slate-400 block text-[9px] uppercase font-bold">Space Encrypted</span>
                  <strong className={`text-xs block mt-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {formatSize(backupTotalSize)}
                  </strong>
                </div>
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900/40 border-slate-850' : 'bg-slate-50 border-slate-100'}`}>
                  <span className="text-slate-400 block text-[9px] uppercase font-bold">Free S3 Alloc</span>
                  <strong className={`text-xs block mt-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {formatSize(Math.max(0, storageLimit - backupTotalSize))}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-150 dark:border-slate-850/60 text-[10px] text-slate-400 leading-normal flex items-center gap-2">
            <Wifi className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Encrypted cloud connection link certified. Cloud retention keeps history compliant.</span>
          </div>
        </motion.div>

        {/* Compression Space Optimization */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className={`p-5 sm:p-6 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          } lg:col-span-1`}
        >
          <h3 className={`font-bold text-xs tracking-wider uppercase mb-4 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            Compression Optimization
          </h3>

          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Files are packed and encrypted pre-upload into optimized ZIP container blocks using Level-9 Deflate compression algorithms.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                  Payload Original Size:
                </span>
                <span className={`font-mono font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {formatSize(originalTotalSize)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  S3 Encrypted Container:
                </span>
                <span className="font-mono font-bold text-emerald-500">
                  {formatSize(backupTotalSize)}
                </span>
              </div>

              {/* Saved space badge */}
              <div className={`p-4 rounded-2xl border flex items-center gap-4 ${
                isDark ? 'bg-emerald-950/10 border-emerald-950/30 text-emerald-300' : 'bg-emerald-50 text-emerald-800 border-emerald-100'
              }`}>
                <div className="p-2.5 bg-emerald-500 text-white rounded-xl shadow-xs">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-wider block opacity-75">STORAGE OPTIMIZATION RATE</span>
                  <span className="text-lg font-black block mt-0.5 leading-none">
                    {savedRatio}% Space Saved
                  </span>
                  <span className="text-[10px] font-mono mt-1 block">
                    Deflated {formatSize(savedBytes > 0 ? savedBytes : 0)} of space
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Compliance Checklist */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`p-5 sm:p-6 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          } lg:col-span-1`}
        >
          <h3 className={`font-bold text-xs tracking-wider uppercase mb-4 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            Security Compliance Audit
          </h3>

          <div className="space-y-3">
            <div className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'border-slate-800/80 bg-slate-900/20' : 'border-slate-100 bg-slate-50/50'}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>AES-256 Bit Encryption</strong>
                <span className="block text-[10px] text-slate-400 mt-0.5">Payloads are encrypted in transport blocks with SHA256 authenticity checks.</span>
              </div>
            </div>

            <div className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'border-slate-800/80 bg-slate-900/20' : 'border-slate-100 bg-slate-50/50'}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>TLS 1.3 Transport Tunnel</strong>
                <span className="block text-[10px] text-slate-400 mt-0.5">Secure handshake connects node backend to storage arrays.</span>
              </div>
            </div>

            <div className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? 'border-slate-800/80 bg-slate-900/20' : 'border-slate-100 bg-slate-50/50'}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Credential Policy verified</strong>
                <span className="block text-[10px] text-slate-400 mt-0.5">Administrative tokens rotate dynamically matching server tokens.</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Interactive Controls & Live Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Controls */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className={`p-5 sm:p-6 rounded-2xl border flex flex-col justify-between ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          } lg:col-span-1`}
        >
          <div>
            <h3 className={`font-bold text-xs tracking-wider uppercase mb-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              On-Demand Handshake Controls
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Trigger on-demand backups or launch the background disk simulator to generate changes in local workspace files.
            </p>

            <div className="space-y-3">
              <button
                onClick={onManualBackup}
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-indigo-500/10 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Trigger On-Demand Vault Backup
              </button>

              <button
                onClick={onStartSimulation}
                disabled={simulating}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
                Simulate Local Directory modifications
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-150 dark:border-slate-850/60 text-[10px] text-slate-400 leading-normal flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Workspace drive contains {localFileCount} tracking files. Changes will auto-commit schedules.</span>
          </div>
        </motion.div>

        {/* Timeline Events Logs */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`p-5 sm:p-6 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          } lg:col-span-2`}
        >
          <h3 className={`font-bold text-xs tracking-wider uppercase mb-4 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            Live Connection Tunnel activity log
          </h3>

          <div className="relative border-l-2 border-slate-100 dark:border-slate-800 pl-4 ml-2 space-y-4 max-h-56 overflow-y-auto pr-2 scrollbar-thin">
            {state.logs.slice(0, 5).map((log) => {
              const isSuccess = log.level === 'success';
              const isError = log.level === 'error';
              const isWarn = log.level === 'warn';

              let dotColor = 'bg-blue-500';
              if (isSuccess) dotColor = 'bg-emerald-500';
              if (isError) dotColor = 'bg-rose-500';
              if (isWarn) dotColor = 'bg-amber-500';

              return (
                <div key={log.id} className="relative">
                  <span className={`absolute -left-[24px] top-1 w-2.5 h-2.5 rounded-full ${dotColor} border-2 ${isDark ? 'border-[#121826]' : 'border-white'}`} />
                  
                  <div className="flex justify-between items-start">
                    <span className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'} leading-none`}>
                      {log.message}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap ml-4 leading-none">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono uppercase tracking-wider">
                    Node ID: {log.id} | Level: {log.level}
                  </p>
                </div>
              );
            })}

            {state.logs.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-12">Handshake logs are currently empty.</p>
            )}
          </div>
        </motion.div>

      </div>

    </div>
  );
}
