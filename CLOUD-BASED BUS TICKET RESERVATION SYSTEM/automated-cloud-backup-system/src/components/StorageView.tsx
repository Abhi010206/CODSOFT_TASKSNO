import React, { useState } from 'react';
import { 
  Database, HardDrive, RefreshCw, Layers, CheckCircle2, Cloud, Info, 
  ExternalLink, Zap, Lock, AlertTriangle, Wifi, WifiOff
} from 'lucide-react';
import { motion } from 'motion/react';
import { ServerState } from '../types';

interface StorageViewProps {
  state: ServerState;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function StorageView({ state, isDark, onShowToast }: StorageViewProps) {
  const [provider, setProvider] = useState<'aws' | 'gcp' | 'azure' | 'dropbox'>('aws');
  
  const storageLimit = 10 * 1024 * 1024; // 10 MB virtual limit
  const backupTotalSize = state.backups.reduce((sum, b) => sum + b.compressedSize, 0);
  const originalTotalSize = state.backups.reduce((sum, b) => sum + b.originalSize, 0);
  const percentUsed = Math.min(100, Math.max(0, (backupTotalSize / storageLimit) * 100));

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getProviderLabel = () => {
    switch (provider) {
      case 'aws': return 'Amazon Web Services S3';
      case 'gcp': return 'Google Cloud Storage buckets';
      case 'azure': return 'Microsoft Azure Blob Vault';
      default: return 'Dropbox Enterprise API';
    }
  };

  const getProviderRegion = () => {
    switch (provider) {
      case 'aws': return 'us-west-2 (Oregon)';
      case 'gcp': return 'asia-east1 (Taiwan)';
      case 'azure': return 'eastus2 (Virginia)';
      default: return 'Global Content Mesh';
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="storage-view">
      
      {/* Upper Grid: 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Main interactive selector */}
        <motion.div 
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`p-5 sm:p-6 rounded-2xl border space-y-6 lg:col-span-7 ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <div>
            <h3 className={`font-bold text-xs tracking-wider uppercase mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              CONNECTED CLOUD STORAGE SYSTEM
            </h3>
            <p className="text-xs text-slate-400">
              Select or shift your cloud backups dynamically. Data transfers adapt automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* AWS */}
            <button
              onClick={() => {
                setProvider('aws');
                onShowToast('Vault switched to Amazon S3. Storage allocations verified.', 'success');
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                provider === 'aws'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
              }`}
            >
              <strong className="block text-xs">AWS S3 Vault</strong>
              <span className="block text-[10px] mt-1 opacity-70">Region: us-west-2</span>
            </button>

            {/* GCP */}
            <button
              onClick={() => {
                setProvider('gcp');
                onShowToast('Vault switched to Google Cloud Storage.', 'success');
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                provider === 'gcp'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
              }`}
            >
              <strong className="block text-xs">Google Cloud Storage</strong>
              <span className="block text-[10px] mt-1 opacity-70">Region: asia-east1</span>
            </button>

            {/* Azure */}
            <button
              onClick={() => {
                setProvider('azure');
                onShowToast('Vault switched to Azure Blob Storage.', 'success');
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                provider === 'azure'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
              }`}
            >
              <strong className="block text-xs">Azure Blob Storage</strong>
              <span className="block text-[10px] mt-1 opacity-70">Region: eastus2</span>
            </button>

            {/* Dropbox */}
            <button
              onClick={() => {
                setProvider('dropbox');
                onShowToast('Vault switched to Dropbox Business API.', 'success');
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                provider === 'dropbox'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
              }`}
            >
              <strong className="block text-xs">Dropbox Enterprise API</strong>
              <span className="block text-[10px] mt-1 opacity-70">Mesh Sync active</span>
            </button>
          </div>

          <hr className="border-slate-150 dark:border-slate-850" />

          {/* Connected state */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              CONNECTION PARAMETERS
            </h4>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850">
                <span className="text-slate-400 text-[10px]">Target Provider</span>
                <span className={`block font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>{getProviderLabel()}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850">
                <span className="text-slate-400 text-[10px]">Active Zone</span>
                <span className={`block font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>{getProviderRegion()}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850">
                <span className="text-slate-400 text-[10px]">Security Standard</span>
                <span className="block font-bold text-emerald-500 mt-1">AES-256 Bit SSL Tunnel</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850">
                <span className="text-slate-400 text-[10px]">API Connection Link</span>
                <span className="block font-bold text-emerald-500 mt-1">Online / Active</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Capacity statistics */}
        <motion.div 
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`p-5 sm:p-6 rounded-2xl border space-y-6 lg:col-span-5 flex flex-col justify-between ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <div className="space-y-6">
            <h3 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              Allocated Capacity Statistics
            </h3>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between items-end text-xs mb-2 font-mono">
                  <span className="text-slate-400">Vault Capacity Rate</span>
                  <span className="font-bold text-indigo-500">{percentUsed.toFixed(2)}%</span>
                </div>
                <div className="w-full bg-slate-150 dark:bg-slate-850 rounded-full h-3 overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percentUsed}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1 text-xs font-mono">
                <div className="flex justify-between py-2 px-1">
                  <span className="text-slate-400">Total Encrypted Space Used</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{formatSize(backupTotalSize)}</span>
                </div>
                <div className="flex justify-between py-2 px-1 border-t border-slate-100 dark:border-slate-850/60">
                  <span className="text-slate-400">Free Vault Storage</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{formatSize(Math.max(0, storageLimit - backupTotalSize))}</span>
                </div>
                <div className="flex justify-between py-2 px-1 border-t border-slate-100 dark:border-slate-850/60">
                  <span className="text-slate-400">Max System Limit Cap</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{formatSize(storageLimit)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-xl border flex items-center gap-3.5 ${
            isDark ? 'bg-indigo-950/20 border-indigo-950/40 text-indigo-300' : 'bg-indigo-50 text-indigo-800 border-indigo-100'
          }`}>
            <Zap className="w-5 h-5 text-indigo-500 shrink-0" />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider block">BANDWIDTH SAVED</span>
              <strong className="text-lg block mt-0.5">
                {originalTotalSize > 0 ? ((1 - backupTotalSize / originalTotalSize) * 100).toFixed(1) : '0'}% Optimization
              </strong>
            </div>
          </div>
        </motion.div>

      </div>

    </div>
  );
}
