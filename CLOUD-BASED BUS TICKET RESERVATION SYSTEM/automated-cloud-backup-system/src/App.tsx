import React, { useState, useEffect } from 'react';
import { 
  Cloud, LayoutDashboard, HardDrive, Clock, RefreshCw, 
  ShieldCheck, Database, Terminal, Search, Bell, User, Check,
  Sun, Moon, AlertTriangle, ShieldAlert, CheckCircle2, Menu, X, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ServerState, BackupConfig } from './types';
import { DashboardView } from './components/DashboardView';
import { DriveView } from './components/DriveView';
import { ScheduleView } from './components/ScheduleView';
import { RestoreView } from './components/RestoreView';
import { LogsView } from './components/LogsView';
import { SecurityView } from './components/SecurityView';
import { StorageView } from './components/StorageView';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  const [state, setState] = useState<ServerState | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [simulating, setSimulating] = useState<boolean>(false);
  
  // Dashboard Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'drive' | 'schedule' | 'restore' | 'storage' | 'logs' | 'security'>('dashboard');
  
  // Responsive sidebar toggles
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  
  // Global toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  
  // Dark/Light Theme state
  const [isDark, setIsDark] = useState<boolean>(false);

  // Search input state
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Dropdown menu state
  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);
  const [showNotificationMenu, setShowNotificationMenu] = useState<boolean>(false);

  // Live backup animation states
  const [activeBackupProgress, setActiveBackupProgress] = useState<number | null>(null);
  const [activeBackupFile, setActiveBackupFile] = useState<string | null>(null);

  const showToast = (text: string, type: ToastMessage['type'] = 'info') => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    setToasts((prev) => [...prev, { id, type, text }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Sync document body background for premium transition
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.body.style.backgroundColor = '#0b0f19'; // deep slate dark
    } else {
      document.documentElement.classList.remove('dark');
      document.body.style.backgroundColor = '#f8fafc'; // light slate
    }
  }, [isDark]);

  // Fetch server state
  const fetchState = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const data: ServerState = await res.json();
        setState(data);
      }
    } catch (err) {
      console.error('Error fetching server state:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Initial load & Polling Loop
  useEffect(() => {
    fetchState();
    const interval = setInterval(() => {
      fetchState(true);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Countdown timer for next scheduled automated backup
  useEffect(() => {
    if (!state || !state.nextBackupTime) {
      setCountdown(null);
      return;
    }

    const timer = setInterval(() => {
      const target = new Date(state.nextBackupTime!).getTime();
      const diff = target - Date.now();
      const secondsLeft = Math.max(0, Math.round(diff / 1000));
      setCountdown(secondsLeft);

      if (secondsLeft === 0) {
        fetchState(true);
        showToast('Automated backup routine completed successfully.', 'success');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [state?.nextBackupTime]);

  // Update configuration parameters
  const handleUpdateConfig = async (newConfig: Partial<BackupConfig>) => {
    if (!state) return;
    setLoading(true);
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...state.config, ...newConfig }),
      });
      if (res.ok) {
        const updatedState = await res.json();
        setState(updatedState);
      }
    } catch (err) {
      console.error('Error updating config:', err);
      showToast('Failed to update config on server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Automated/Interactive Manual Backup simulation
  const handleManualBackup = async () => {
    if (!state) return;
    if (state.localFiles.length === 0) {
      showToast('Backup skipped: Workspace drive is empty', 'warn');
      return;
    }

    showToast('Initializing secure backup pipeline...', 'info');
    
    // Animate active upload process
    let currentProgress = 0;
    const fileList = state.localFiles.map(f => f.path);
    let currentFileIndex = 0;

    const progressTimer = setInterval(() => {
      currentProgress += 10;
      setActiveBackupProgress(currentProgress);
      
      // Rotate active files for beautiful feedback
      if (fileList.length > 0) {
        currentFileIndex = Math.min(fileList.length - 1, Math.floor((currentProgress / 100) * fileList.length));
        setActiveBackupFile(fileList[currentFileIndex]);
      }

      if (currentProgress >= 100) {
        clearInterval(progressTimer);
        
        // Execute actual trigger on server
        setTimeout(async () => {
          setLoading(true);
          try {
            const res = await fetch('/api/backup/trigger', { method: 'POST' });
            if (res.ok) {
              const data = await res.json();
              setState(data.state);
              showToast('Vault backup archive created successfully!', 'success');
            } else {
              const errData = await res.json();
              showToast(errData.error || 'Backup routine failed.', 'error');
            }
          } catch (err) {
            console.error('Backup trigger error:', err);
            showToast('Backup failed due to a transport error.', 'error');
          } finally {
            setLoading(false);
            setActiveBackupProgress(null);
            setActiveBackupFile(null);
          }
        }, 300);
      }
    }, 200);
  };

  // Restore action
  const handleRestoreBackup = async (backupId: string, restoreOption: 'overwrite' | 'clean' | 'skip') => {
    setLoading(true);
    try {
      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupId, restoreOption }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        showToast('Restore process completed. Files rebuilt.', 'success');
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Restore routine failed.', 'error');
      }
    } catch (err) {
      console.error('Restore error:', err);
      showToast('Restoration failed due to a transport error.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Delete restore point
  const handleDeleteBackup = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/backup/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const updatedState = await res.json();
        setState(updatedState);
        showToast(`Recovery snapshot ${id} successfully removed.`, 'success');
      }
    } catch (err) {
      console.error('Error deleting backup:', err);
      showToast('Failed to purge selected recovery point.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Save local file
  const handleSaveFile = async (filePath: string, content: string) => {
    try {
      const res = await fetch('/api/local-file/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath, content }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error('Error saving file:', err);
    }
  };

  // Delete local file
  const handleDeleteFile = async (filePath: string) => {
    try {
      const res = await fetch('/api/local-file/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error('Error deleting file:', err);
    }
  };

  // Simulate file changes/creations
  const handleSimulateActivity = async () => {
    setSimulating(true);
    showToast('Starting file system write simulator...', 'info');
    try {
      const res = await fetch('/api/local-file/simulate', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        showToast('IO simulation successful: File updates committed.', 'success');
      }
    } catch (err) {
      console.error('Error simulating file activity:', err);
      showToast('Simulation sequence aborted.', 'error');
    } finally {
      setSimulating(false);
    }
  };

  // Clear system logs
  const handleClearLogs = async () => {
    try {
      const res = await fetch('/api/logs/clear', { method: 'POST' });
      if (res.ok) {
        const updatedState = await res.json();
        setState(updatedState);
      }
    } catch (err) {
      console.error('Error clearing logs:', err);
    }
  };

  if (!state) {
    return (
      <div className="min-h-screen bg-[#080d1a] flex flex-col items-center justify-center p-6 font-sans">
        <div className="flex flex-col items-center text-center max-w-sm">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-4">
            <Cloud className="w-8 h-8 text-indigo-400 animate-pulse" />
            <div className="absolute inset-0 rounded-2xl border-2 border-indigo-500/30 border-t-transparent animate-spin" />
          </div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-wide">
            Connecting Secure Storage Nodes
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs mt-1">
            Establishing transport handshake and mapping repository blocks...
          </p>
        </div>
      </div>
    );
  }

  // Handle global search input mapping to navigation tabs
  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalSearch) return;
    const lower = globalSearch.toLowerCase();
    
    if (lower.includes('sched') || lower.includes('cron') || lower.includes('time')) {
      setActiveTab('schedule');
    } else if (lower.includes('file') || lower.includes('doc') || lower.includes('drive')) {
      setActiveTab('drive');
    } else if (lower.includes('rest') || lower.includes('back')) {
      setActiveTab('restore');
    } else if (lower.includes('log') || lower.includes('terminal')) {
      setActiveTab('logs');
    } else if (lower.includes('sec') || lower.includes('crypt')) {
      setActiveTab('security');
    } else if (lower.includes('stor') || lower.includes('limit')) {
      setActiveTab('storage');
    } else {
      showToast(`No layout tab matching "${globalSearch}".`, 'info');
    }
    setGlobalSearch('');
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'drive', label: 'Storage Drive', icon: HardDrive },
    { id: 'schedule', label: 'Schedule Engine', icon: Clock },
    { id: 'restore', label: 'Recovery Vault', icon: RefreshCw },
    { id: 'storage', label: 'Cloud Allocations', icon: Database },
    { id: 'security', label: 'Compliance Audit', icon: ShieldCheck },
    { id: 'logs', label: 'System Logs', icon: Terminal }
  ] as const;

  return (
    <div className={`min-h-screen font-sans antialiased flex flex-col transition-colors duration-250 ${
      isDark ? 'bg-[#0b0f19] text-slate-100 dark' : 'bg-slate-50/50 text-slate-800'
    }`}>
      
      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* Top Professional Header */}
      <header className={`sticky top-0 z-40 border-b transition-colors backdrop-blur-md ${
        isDark ? 'bg-[#0b0f19]/90 border-slate-900/60' : 'bg-white/90 border-slate-200/60'
      }`}>
        <div className="mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Sidebar Mobile Toggle & Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 lg:hidden cursor-pointer transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5 text-slate-400" /> : <Menu className="w-5 h-5 text-slate-400" />}
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white rounded-xl shadow-sm shadow-indigo-500/20">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className={`font-bold text-sm tracking-tight leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  VaultSaaS
                </span>
                <span className="text-[10px] text-slate-400 tracking-wider font-semibold uppercase leading-none">
                  Secure Cloud
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar Form */}
          <form onSubmit={handleGlobalSearchSubmit} className="flex-1 max-w-md hidden md:block">
            <div className="relative group">
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input
                type="text"
                placeholder="Search drive files, rules, or system telemetry..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className={`w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border focus:outline-hidden transition-all duration-200 ${
                  isDark 
                    ? 'bg-slate-900/50 border-slate-800 text-slate-200 focus:border-indigo-500/60 focus:bg-slate-900' 
                    : 'bg-slate-100/60 border-slate-200/80 text-slate-700 focus:border-indigo-500 focus:bg-white'
                }`}
              />
            </div>
          </form>

          {/* Header Controls HUD */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setIsDark(!isDark)}
              className={`p-2 rounded-xl border hover:shadow-sm transition-all duration-150 cursor-pointer ${
                isDark 
                  ? 'border-slate-800 bg-slate-900 text-amber-400 hover:text-amber-300' 
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Drawer Button */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotificationMenu(!showNotificationMenu);
                  setShowProfileMenu(false);
                }}
                className={`p-2 rounded-xl border hover:shadow-sm transition-all duration-150 relative cursor-pointer ${
                  isDark 
                    ? 'border-slate-800 bg-slate-900 text-indigo-400 hover:text-indigo-300' 
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-indigo-600'
                }`}
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-900" />
              </button>

              <AnimatePresence>
                {showNotificationMenu && (
                  <>
                    {/* Backdrop cover to click out */}
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotificationMenu(false)} />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className={`absolute right-0 mt-2 w-80 rounded-2xl border shadow-xl z-50 overflow-hidden text-xs py-1 ${
                        isDark ? 'bg-slate-900 border-slate-850' : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <div className="p-3.5 border-b border-slate-100 dark:border-slate-800/80 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                        <span className="font-bold text-slate-700 dark:text-slate-300">System Activity notifications</span>
                        <span className="text-[9px] text-indigo-500 font-bold uppercase tracking-wider">Live Connection</span>
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/50 font-sans">
                        {state.logs.slice(0, 4).map((l) => (
                          <div key={l.id} className="p-3 hover:bg-slate-50/60 dark:hover:bg-slate-850/40 transition-colors">
                            <div className="flex justify-between items-start mb-1 gap-2">
                              <span className={`font-bold uppercase text-[9px] ${
                                l.level === 'success' ? 'text-emerald-500' : l.level === 'error' ? 'text-rose-500' : l.level === 'warn' ? 'text-amber-500' : 'text-indigo-500'
                              }`}>
                                {l.level}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {new Date(l.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 leading-normal text-[11px]">{l.message}</p>
                          </div>
                        ))}
                        {state.logs.length === 0 && (
                          <div className="p-6 text-center text-slate-400 dark:text-slate-500">
                            No notifications at this time.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <span className="w-px h-5 bg-slate-250 dark:bg-slate-800" />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotificationMenu(false);
                }}
                className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-150/50 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                  BP
                </div>
                <div className="text-left hidden sm:block">
                  <span className={`block text-xs font-bold leading-none ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    Black Panther
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium tracking-wide mt-0.5 block">
                    Cloud Administrator
                  </span>
                </div>
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)} />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className={`absolute right-0 mt-2 w-56 rounded-2xl border shadow-xl z-50 overflow-hidden text-xs py-1.5 ${
                        isDark ? 'bg-slate-900 border-slate-850' : 'bg-white border-slate-200/80 text-slate-700'
                      }`}
                    >
                      <div className="p-3 border-b border-slate-100 dark:border-slate-800/80">
                        <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">Black Panther</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-0.5 block truncate">blackpanther@gmail.com</span>
                      </div>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          showToast('Credential certificate validated successfully.', 'success');
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-indigo-500 hover:text-white transition-colors flex items-center gap-2 font-medium cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" /> Credentials Status
                      </button>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          showToast('Mock system session ended.', 'info');
                        }}
                        className="w-full text-left px-3 py-2.5 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors flex items-center gap-2 font-medium border-t border-slate-100 dark:border-slate-800/50 cursor-pointer"
                      >
                        Logout System
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </header>

      {/* Main Screen Layout Container */}
      <div className="flex-1 flex flex-col lg:flex-row relative">

        {/* Sidebar Left Navigation Panel */}
        <aside className={`lg:w-60 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] border-r transition-all z-35 shrink-0 ${
          isDark ? 'bg-[#0b0f19] border-slate-900/60' : 'bg-white border-slate-200/60'
        } ${
          sidebarOpen ? 'fixed inset-y-0 left-0 w-64 pt-16' : 'hidden lg:block'
        }`}>
          <div className="p-4 flex flex-col justify-between h-full">
            
            {/* Nav Menu */}
            <div className="space-y-1">
              {navItems.map((item) => {
                const isSelected = activeTab === item.id;
                const IconComp = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-left transition-all duration-150 relative cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100/50 dark:hover:bg-slate-900/40'
                    }`}
                  >
                    <IconComp className="w-4.5 h-4.5 shrink-0" />
                    <span>{item.label}</span>
                    {isSelected && (
                      <motion.div 
                        layoutId="activeTabIndicator" 
                        className="absolute right-2.5 w-1.5 h-1.5 rounded-full bg-white" 
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sidebar Footer Info */}
            <div className="pt-4 border-t border-slate-150 dark:border-slate-850">
              <div className="flex items-center gap-2.5 text-[10px] font-mono text-slate-400">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-medium tracking-wide">
                  Secure S3 Vault Connection
                </span>
              </div>
            </div>

          </div>
        </aside>

        {/* Dynamic Screen View Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'dashboard' && (
                <DashboardView
                  state={state}
                  countdown={countdown}
                  loading={loading}
                  onManualBackup={handleManualBackup}
                  isDark={isDark}
                  onShowToast={showToast}
                  activeBackupProgress={activeBackupProgress}
                  activeBackupFile={activeBackupFile}
                  onStartSimulation={handleSimulateActivity}
                  simulating={simulating}
                />
              )}

              {activeTab === 'drive' && (
                <DriveView
                  state={state}
                  onSaveFile={handleSaveFile}
                  onDeleteFile={handleDeleteFile}
                  onSimulateActivity={handleSimulateActivity}
                  simulating={simulating}
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleView
                  state={state}
                  onUpdateConfig={handleUpdateConfig}
                  loading={loading}
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'restore' && (
                <RestoreView
                  backups={state.backups}
                  onRestore={handleRestoreBackup}
                  onDeleteBackup={handleDeleteBackup}
                  loading={loading}
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'storage' && (
                <StorageView
                  state={state}
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'security' && (
                <SecurityView
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'logs' && (
                <LogsView
                  state={state}
                  onClearLogs={handleClearLogs}
                  loading={loading}
                  isDark={isDark}
                  onShowToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

      </div>
    </div>
  );
}
