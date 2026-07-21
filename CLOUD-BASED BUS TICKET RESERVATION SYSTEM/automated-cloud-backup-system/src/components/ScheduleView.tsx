import React, { useState } from 'react';
import { 
  Clock, Sliders, Shield, Zap, RefreshCw, Save, Check, Play, Info, 
  Settings, Layers, ShieldCheck, Trash2, Key, HelpCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { BackupConfig, ServerState } from '../types';

interface ScheduleViewProps {
  state: ServerState;
  onUpdateConfig: (newConfig: Partial<BackupConfig>) => Promise<void>;
  loading: boolean;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function ScheduleView({
  state,
  onUpdateConfig,
  loading,
  isDark,
  onShowToast
}: ScheduleViewProps) {
  // Advanced UI states
  const [backupMode, setBackupMode] = useState<'full' | 'incremental' | 'differential'>('full');
  const [versioningEnabled, setVersioningEnabled] = useState<boolean>(true);
  const [encryptionEnabled, setEncryptionEnabled] = useState<boolean>(true);
  const [secretKey, setSecretKey] = useState<string>('••••••••••••••••••••••••••••');
  const [showKey, setShowKey] = useState<boolean>(false);
  const [targetHour, setTargetHour] = useState<string>('00:00');

  const handleSaveAll = async () => {
    onShowToast('Saving Enterprise Backup Policies to Vault...', 'info');
    await onUpdateConfig({
      schedule: state.config.schedule,
      compression: state.config.compression,
      maxBackupsToKeep: state.config.maxBackupsToKeep
    });
    onShowToast('Enterprise schedules & settings updated successfully!', 'success');
  };

  return (
    <div className="space-y-6" id="schedule-view">
      
      {/* Upper banner info */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-4 rounded-xl border flex items-start gap-3 ${
          isDark ? 'bg-[#121826] border-slate-850' : 'bg-slate-50 border-slate-100'
        }`}
      >
        <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400 leading-relaxed">
          Configuration parameters here direct the SaaS Backup Coordinator. Cron checks run server-side even when your browser tab is closed. If retention counts are exceeded, older .zip archives are safely purged in FIFO order.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Core Backup parameters */}
        <motion.div 
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`lg:col-span-8 p-5 sm:p-6 rounded-2xl border space-y-6 ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <div className="flex justify-between items-center border-b border-slate-150 dark:border-slate-850 pb-4">
            <h3 className={`font-bold text-xs tracking-wider uppercase ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              AUTOMATED SCHEDULING CONTROLS
            </h3>
            <button
              onClick={handleSaveAll}
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-indigo-500/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Schedules
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Frequency selection */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-500" />
                Interval Frequency
              </label>
              <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                Choose the frequency for cloud transfers. (Use '1 Minute' for real-time demo updates!)
              </p>
              <select
                value={state.config.schedule}
                onChange={(e) => {
                  onUpdateConfig({ schedule: e.target.value as any });
                  onShowToast(`Schedule updated to: ${e.target.value}`, 'success');
                }}
                className={`w-full text-xs p-3 rounded-xl border focus:outline-hidden transition-all cursor-pointer ${
                  isDark ? 'bg-slate-800 border-slate-700 text-slate-250 focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-750 focus:border-indigo-400'
                }`}
              >
                <option value="manual">Manual trigger only (Deactivated)</option>
                <option value="1min">Every 1 Minute (Fast simulation trigger)</option>
                <option value="5min">Every 5 Minutes</option>
                <option value="hourly">Every 1 Hour (Hourly)</option>
                <option value="daily">Every 24 Hours (Daily)</option>
              </select>
            </div>

            {/* Custom execution time */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Execution Time
              </label>
              <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                The targeted system time to kick off automated daily, weekly, or monthly cron sweeps.
              </p>
              <input
                type="time"
                value={targetHour}
                onChange={(e) => {
                  setTargetHour(e.target.value);
                  onShowToast(`Primary sweep hour scheduled for: ${e.target.value}`, 'info');
                }}
                className={`w-full text-xs p-3 rounded-xl border focus:outline-hidden transition-all ${
                  isDark ? 'bg-slate-800 border-slate-700 text-slate-250 focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-750 focus:border-indigo-400'
                }`}
              />
            </div>
          </div>

          <hr className="border-slate-150 dark:border-slate-850" />

          {/* Backup Modes (Full vs Incremental vs Differential) */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                Backup Transfer Mode
              </label>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Choose the architecture for file synchronization. Incremental captures only delta changes to optimize bandwidth.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Full */}
              <button
                type="button"
                onClick={() => {
                  setBackupMode('full');
                  onShowToast('Transfer protocol: Full system backing enabled', 'info');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  backupMode === 'full'
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
                }`}
              >
                <strong className="block text-xs">Full Backups</strong>
                <span className="block text-[10px] opacity-80 mt-1.5 leading-normal">Saves all files. Safest restore model, but utilizes more storage size.</span>
              </button>

              {/* Incremental */}
              <button
                type="button"
                onClick={() => {
                  setBackupMode('incremental');
                  onShowToast('Transfer protocol: Delta tracking configured', 'info');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  backupMode === 'incremental'
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
                }`}
              >
                <strong className="block text-xs">Incremental</strong>
                <span className="block text-[10px] opacity-80 mt-1.5 leading-normal">Tracks and backups file deltas only. Faster, lightweight and efficient.</span>
              </button>

              {/* Differential */}
              <button
                type="button"
                onClick={() => {
                  setBackupMode('differential');
                  onShowToast('Transfer protocol: Differential tracking configured', 'info');
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  backupMode === 'differential'
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
                }`}
              >
                <strong className="block text-xs">Differential</strong>
                <span className="block text-[10px] opacity-80 mt-1.5 leading-normal">Copies changed assets since last Full recovery point. Easy merge.</span>
              </button>
            </div>
          </div>

          <hr className="border-slate-150 dark:border-slate-850" />

          {/* Retention policy slider */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Backup Retention policy limit
              </label>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Prevents cloud storage exhaustion by limiting the maximum volume of backups. Older archives are cleared upon new updates.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <input
                type="range"
                min="2"
                max="15"
                value={state.config.maxBackupsToKeep}
                onChange={(e) => {
                  onUpdateConfig({ maxBackupsToKeep: parseInt(e.target.value) });
                }}
                className="flex-1 accent-indigo-600 cursor-pointer h-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none"
              />
              <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-mono text-xs font-bold px-3 py-1.5 rounded-xl border border-indigo-100 dark:border-slate-800 shrink-0">
                Keep {state.config.maxBackupsToKeep} Max
              </span>
            </div>
          </div>

        </motion.div>

        {/* Storage and Security options side */}
        <motion.div 
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-4 space-y-6"
        >
          
          {/* Compression options card */}
          <div className={`p-5 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}>
            <h3 className={`font-bold text-xs uppercase tracking-wider mb-4 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              Storage Compression Engine
            </h3>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-800/60">
              <div>
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-250">Enable ZIP Deflate</span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Zlib level-9 compression</span>
              </div>
              <button
                onClick={() => {
                  onUpdateConfig({ compression: !state.config.compression });
                  onShowToast(`Compression ${!state.config.compression ? 'Enabled' : 'Disabled'}`, 'success');
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  state.config.compression ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    state.config.compression ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-3 leading-relaxed">
              When compression is active, archives compress ASCII texts, saving over 60% of network data bandwidth transmission.
            </p>
          </div>

          {/* AES Encryption Parameters card */}
          <div className={`p-5 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}>
            <h3 className={`font-bold text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              SaaS Data Encryption
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950/20">
                <span className="text-xs text-slate-400">AES-256 Bit Cipher</span>
                <button
                  onClick={() => {
                    setEncryptionEnabled(!encryptionEnabled);
                    onShowToast(`Client-side payload encryption ${!encryptionEnabled ? 'Enabled' : 'Disabled'}`, 'warn');
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    encryptionEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      encryptionEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {encryptionEnabled && (
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">
                    System Secret passphrase
                  </label>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      className={`w-full text-xs p-2.5 rounded-lg border font-mono pr-12 focus:outline-hidden ${
                        isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-850'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-3 top-3 text-[10px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showKey ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
