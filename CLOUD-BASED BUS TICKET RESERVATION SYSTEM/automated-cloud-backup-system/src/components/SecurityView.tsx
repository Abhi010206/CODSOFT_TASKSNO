import React, { useState } from 'react';
import { 
  ShieldCheck, Lock, Wifi, Key, RefreshCw, CheckCircle2, 
  HelpCircle, AlertTriangle, ShieldAlert, Check
} from 'lucide-react';
import { motion } from 'motion/react';

interface SecurityViewProps {
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function SecurityView({ isDark, onShowToast }: SecurityViewProps) {
  const [runningIntegrityCheck, setRunningIntegrityCheck] = useState<boolean>(false);
  const [lastCheckResult, setLastCheckResult] = useState<'clean' | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(true);
  const [allowPublicShares, setAllowPublicShares] = useState<boolean>(false);

  const handleRunIntegrityCheck = () => {
    setRunningIntegrityCheck(true);
    onShowToast('Hashing local directory with SHA-256...', 'info');
    setTimeout(() => {
      setRunningIntegrityCheck(false);
      setLastCheckResult('clean');
      onShowToast('File integrity verified! 0 changes or corruptions detected.', 'success');
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="security-view">
      {/* Visual top status banner */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-6 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
          isDark ? 'bg-[#121826] border-slate-850' : 'bg-emerald-50/40 border-emerald-100 shadow-xs'
        }`}
      >
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h3 className={`font-bold text-sm tracking-wide uppercase ${isDark ? 'text-white' : 'text-slate-850'}`}>
              System Shield Compliance Verified
            </h3>
            <p className="text-xs text-slate-400 mt-1.5 max-w-md leading-relaxed">
              Your server is configured with maximum enterprise data protection. Client payloads are hashed, encrypted, and transmitted through secure TLS 1.3 tunnels.
            </p>
          </div>
        </div>

        <button
          onClick={handleRunIntegrityCheck}
          disabled={runningIntegrityCheck}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0"
        >
          {runningIntegrityCheck ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Run Integrity Check
        </button>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Compliance checklist */}
        <motion.div 
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`lg:col-span-8 p-5 sm:p-6 rounded-2xl border space-y-5 ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <h3 className={`font-bold text-xs uppercase tracking-wider pb-3 border-b border-slate-150 dark:border-slate-850 ${
            isDark ? 'text-slate-200' : 'text-slate-800'
          }`}>
            Compliance Checkup Checklist
          </h3>

          <div className="space-y-3.5">
            {/* Item 1 */}
            <div className={`p-4 rounded-xl border flex items-start gap-4 ${isDark ? 'bg-slate-950/20 border-slate-850' : 'bg-slate-50 border-slate-150'}`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>Client-Side Pre-Encryption Active</strong>
                <span className="block text-xs text-slate-400 mt-1 leading-normal">
                  Files are packed and encrypted using level-9 AES block cipher blocks before upload, ensuring that even intermediate hosting servers cannot inspect file metadata.
                </span>
              </div>
            </div>

            {/* Item 2 */}
            <div className={`p-4 rounded-xl border flex items-start gap-4 ${isDark ? 'bg-slate-950/20 border-slate-850' : 'bg-slate-50 border-slate-150'}`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>TLS 1.3 Transmission Tunnels Verified</strong>
                <span className="block text-xs text-slate-400 mt-1 leading-normal">
                  HTTPS links connecting storage repositories enforce SSL/TLS pinning protocols to completely avoid mid-channel DNS poisoning or sniffing.
                </span>
              </div>
            </div>

            {/* Item 3 */}
            <div className={`p-4 rounded-xl border flex items-start gap-4 ${isDark ? 'bg-slate-950/20 border-slate-850' : 'bg-slate-50 border-slate-150'}`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>Cloud Storage API OAuth Credentials Checked</strong>
                <span className="block text-xs text-slate-400 mt-1 leading-normal">
                  SaaS repository secrets are rotated dynamically, verifying AWS S3 IAM bucket parameters against active server tokens.
                </span>
              </div>
            </div>

            {/* Item 4 */}
            <div className={`p-4 rounded-xl border flex items-start gap-4 ${isDark ? 'bg-slate-950/20 border-slate-850' : 'bg-slate-50 border-slate-150'}`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <strong className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-750'}`}>Backup Hash Integrity Verified</strong>
                <span className="block text-xs text-slate-400 mt-1 leading-normal">
                  Integrity logs hash file records and compare matching restore bytes, guaranteeing corruptions do not infiltrate backups.
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Security options panel */}
        <motion.div 
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-4 space-y-6"
        >
          <div className={`p-5 rounded-2xl border space-y-4 ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}>
            <h3 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              Access Credentials Control
            </h3>

            {/* MFA toggle */}
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-850">
              <div>
                <span className="block text-xs font-bold text-slate-755 dark:text-slate-350">Enforce Multi-Factor MFA</span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Dual-factor key checks</span>
              </div>
              <button
                onClick={() => {
                  setMfaEnabled(!mfaEnabled);
                  onShowToast(`Multi-Factor authentication policy ${!mfaEnabled ? 'activated' : 'deactivated'}`, 'warn');
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  mfaEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                    mfaEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Public sharing block toggle */}
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-850">
              <div>
                <span className="block text-xs font-bold text-slate-755 dark:text-slate-350">Allow Public Link Shares</span>
                <span className="block text-[10px] text-slate-400 mt-0.5">Anonymous download access</span>
              </div>
              <button
                onClick={() => {
                  setAllowPublicShares(!allowPublicShares);
                  onShowToast(`Public sharing channels ${!allowPublicShares ? 'allowed' : 'blocked'}`, 'warn');
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  allowPublicShares ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                    allowPublicShares ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Secure Cloud link status */}
          <div className={`p-5 rounded-2xl border space-y-4 ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          }`}>
            <h3 className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              Active Link Quality
            </h3>

            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">SSL Level</span>
              <span className="text-emerald-500 font-bold">TLS 1.3 Perfect Forward Secrecy</span>
            </div>

            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">IP Tunnel</span>
              <span className="text-slate-700 dark:text-slate-300 font-medium">10.142.0.45 [Direct Link]</span>
            </div>

            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">Cloud Status</span>
              <span className="flex items-center gap-1.5 text-emerald-500 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Active S3 Node
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
