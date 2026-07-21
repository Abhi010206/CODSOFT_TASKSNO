import React, { useState, useEffect } from 'react';
import { 
  Cloud, HardDrive, Files, History, Settings, User, 
  Search, RefreshCw, AlertCircle, ShieldAlert, Key, Loader2,
  FolderOpen, FileText, Image, Video, Music, Archive, File
} from 'lucide-react';
import { FileRecord, StorageStats, ActivityLog, FileCategory, UserProfile } from './types';
import { StatsGrid } from './components/StatsGrid';
import { UploadZone } from './components/UploadZone';
import { FileBrowser } from './components/FileBrowser';
import { SettingsTab } from './components/SettingsTab';
import { ActivityLogs } from './components/ActivityLogs';
import { FilePreviewModal } from './components/FilePreviewModal';
import { ShareModal } from './components/ShareModal';

export default function App() {
  // Tabs: 'files' | 'settings' | 'logs'
  const [activeTab, setActiveTab] = useState<'files' | 'settings' | 'logs'>('files');
  const [activeCategory, setActiveCategory] = useState<FileCategory | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Data State
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [stats, setStats] = useState<StorageStats>({
    totalSize: 0,
    totalFiles: 0,
    categoryCounts: { document: 0, image: 0, video: 0, audio: 0, archive: 0, other: 0 },
    categorySizes: { document: 0, image: 0, video: 0, audio: 0, archive: 0, other: 0 }
  });
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([
    { id: 'alice', email: 'alice@cloudbox.io', role: 'user' },
    { id: 'bob', email: 'bob@cloudbox.io', role: 'user' },
    { id: 'admin', email: 'admin@cloudbox.io', role: 'admin' }
  ]);
  const [currentUser, setCurrentUser] = useState<UserProfile>({
    id: 'bob',
    email: 'bob@cloudbox.io',
    role: 'user'
  });

  // UI state
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [activeProvider, setActiveProvider] = useState<'local' | 's3'>('local');
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Modals state
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [shareFile, setShareFile] = useState<FileRecord | null>(null);

  // Fetch Current Active Configuration Provider
  const fetchProviderConfig = () => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setActiveProvider(data.provider || 'local');
      })
      .catch(err => console.error('Failed to load active provider', err));
  };

  // Main data fetcher
  const fetchFiles = () => {
    setIsLoadingFiles(true);
    setGlobalError(null);

    const queryParams = new URLSearchParams();
    if (activeCategory !== 'all') queryParams.append('category', activeCategory);
    if (searchTerm) queryParams.append('search', searchTerm);

    fetch(`/api/files?${queryParams.toString()}`, {
      headers: {
        'x-user-id': currentUser.id,
        'x-user-email': currentUser.email,
        'x-user-role': currentUser.role
      }
    })
      .then(async res => {
        if (!res.ok) {
          throw new Error('Database query rejected by access policies.');
        }
        return res.json();
      })
      .then((data: FileRecord[]) => {
        setFiles(data);
      })
      .catch((err: any) => {
        setGlobalError(err.message || 'Failed to list directory contents.');
      })
      .finally(() => {
        setIsLoadingFiles(false);
      });
  };

  const fetchStatsAndLogs = () => {
    setIsLoadingStats(true);
    fetch('/api/stats', {
      headers: {
        'x-user-id': currentUser.id,
        'x-user-email': currentUser.email,
        'x-user-role': currentUser.role
      }
    })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(data => {
        setStats(data.stats);
        setLogs(data.logs);
      })
      .catch(() => {
        console.error('Failed to sync storage statistics.');
      })
      .finally(() => {
        setIsLoadingStats(false);
      });
  };

  // Sync data whenever filters, active tab, or user persona changes
  useEffect(() => {
    fetchFiles();
    fetchStatsAndLogs();
  }, [activeCategory, searchTerm, currentUser]);

  useEffect(() => {
    fetchProviderConfig();
  }, []);

  const handleTogglePermission = async (id: string, isPublic: boolean) => {
    try {
      const response = await fetch(`/api/files/${id}/permission`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
          'x-user-email': currentUser.email,
          'x-user-role': currentUser.role
        },
        body: JSON.stringify({ isPublic })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Server rejected state mutation.');
      }

      // Sync views
      fetchFiles();
      fetchStatsAndLogs();
    } catch (err: any) {
      alert(err.message || 'Permission adjustment failed');
    }
  };

  const handleDeleteFile = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this file? This action is irreversible.')) {
      return;
    }

    try {
      const response = await fetch(`/api/files/${id}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': currentUser.id,
          'x-user-email': currentUser.email,
          'x-user-role': currentUser.role
        }
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Server rejected deletion request.');
      }

      // Sync views
      fetchFiles();
      fetchStatsAndLogs();
    } catch (err: any) {
      alert(err.message || 'Failed to delete file.');
    }
  };

  const handleSyncAll = () => {
    fetchFiles();
    fetchStatsAndLogs();
    fetchProviderConfig();
  };

  return (
    <div className="min-h-screen bg-[#fcfdfe] flex flex-col font-sans">
      {/* Upper Navigation Bar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20">
              <Cloud size={22} />
            </div>
            <div>
              <h1 className="font-display font-bold text-gray-800 text-base leading-tight tracking-tight flex items-center gap-1.5">
                CloudBox Storage
                <span className={`inline-block text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                  activeProvider === 's3' 
                    ? 'bg-orange-50 text-orange-600 border border-orange-100' 
                    : 'bg-blue-50 text-blue-600 border border-blue-100'
                }`}>
                  {activeProvider === 's3' ? 'AWS S3 mode' : 'Local mode'}
                </span>
              </h1>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Secure File Explorer</p>
            </div>
          </div>

          {/* User Persona Switcher (For proving access permissions) */}
          <div className="flex items-center gap-2">
            <div className="bg-gray-50/50 border border-gray-150 px-3 py-1.5 rounded-xl flex items-center gap-2">
              <User size={14} className="text-gray-400" />
              <div className="text-left hidden md:block">
                <p className="text-[9px] font-bold text-gray-400 uppercase leading-none">Testing Persona</p>
                <p className="text-xs font-semibold text-gray-700 mt-0.5">{currentUser.email}</p>
              </div>
              <select
                id="user-persona-select"
                value={currentUser.id}
                onChange={(e) => {
                  const target = profiles.find(p => p.id === e.target.value);
                  if (target) {
                    setCurrentUser(target);
                    // Clear modal views on session switch for security
                    setPreviewFile(null);
                    setShareFile(null);
                  }
                }}
                className="text-xs font-bold text-gray-600 bg-transparent border-none focus:outline-none pl-1 cursor-pointer pr-1"
                title="Switch persona to verify security policies and file isolation rules"
              >
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.id.toUpperCase()} ({p.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleSyncAll}
              className="p-2 hover:bg-gray-50 rounded-xl border border-gray-100 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              title="Force Directory Refresh"
            >
              <RefreshCw size={15} />
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row gap-6">
        
        {/* Left Side: Directory Sidebar */}
        <aside className="w-full md:w-60 shrink-0 space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">My Vault</h4>
            
            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('all'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <FolderOpen size={16} />
              <span>All Directories</span>
            </button>

            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('document'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'document'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <FileText size={16} className="text-blue-500" />
              <span>Documents</span>
            </button>

            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('image'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'image'
                  ? 'bg-pink-50 text-pink-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Image size={16} className="text-pink-500" />
              <span>Images</span>
            </button>

            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('video'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'video'
                  ? 'bg-purple-50 text-purple-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Video size={16} className="text-purple-500" />
              <span>Videos</span>
            </button>

            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('audio'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'audio'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Music size={16} className="text-emerald-500" />
              <span>Audio</span>
            </button>

            <button
              onClick={() => { setActiveTab('files'); setActiveCategory('archive'); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'files' && activeCategory === 'archive'
                  ? 'bg-amber-50 text-amber-700'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Archive size={16} className="text-amber-500" />
              <span>Archives</span>
            </button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Controls</h4>

            <button
              onClick={() => setActiveTab('logs')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'logs'
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <History size={16} />
              <span>Audit Trail Logs</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-left ${
                activeTab === 'settings'
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Settings size={16} />
              <span>Cloud S3 Config</span>
            </button>
          </div>

          <div className="bg-blue-600/5 border border-blue-500/10 p-4 rounded-2xl text-xs space-y-2">
            <h5 className="font-bold text-blue-800 flex items-center gap-1.5">
              <ShieldAlert size={14} />
              Secure Isolation Policy
            </h5>
            <p className="text-blue-700/80 leading-relaxed font-medium">
              Alice and Bob have strictly isolated file access policies. Private files are locked; only shareable public links bypass isolation securely.
            </p>
          </div>
        </aside>

        {/* Right Side: Main Dashboard Panels */}
        <main className="flex-1 min-w-0">
          
          {globalError && (
            <div id="global-error-banner" className="mb-6 flex items-start gap-3 bg-red-50 text-red-700 p-4 rounded-2xl border border-red-100 text-sm">
              <AlertCircle className="shrink-0 mt-0.5" size={16} />
              <div>
                <p className="font-bold">Access Alert</p>
                <p className="mt-0.5 opacity-90">{globalError}</p>
              </div>
            </div>
          )}

          {activeTab === 'files' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Core Statistics counters */}
              <StatsGrid stats={stats} />

              {/* Upload Handler */}
              <UploadZone 
                onUploadSuccess={() => {
                  fetchFiles();
                  fetchStatsAndLogs();
                }}
                currentUser={currentUser}
              />

              {/* Filtering & Search control bar */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex flex-col md:flex-row items-center gap-4">
                <div className="relative w-full md:flex-1">
                  <Search className="absolute left-3.5 top-3 text-gray-400" size={16} />
                  <input
                    type="text"
                    placeholder="Search files by keyword..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 focus:outline-none focus:border-blue-500 rounded-xl text-sm"
                  />
                </div>
                {activeCategory !== 'all' && (
                  <div className="flex items-center gap-2 self-start md:self-auto bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 text-blue-700 font-semibold text-xs">
                    <span>Filtering Category:</span>
                    <strong className="uppercase">{activeCategory}</strong>
                    <button onClick={() => setActiveCategory('all')} className="hover:text-blue-900 cursor-pointer text-xs leading-none font-bold ml-1">×</button>
                  </div>
                )}
              </div>

              {/* File Table / Grid Browser */}
              <FileBrowser
                files={files}
                isLoading={isLoadingFiles}
                onRefresh={handleSyncAll}
                onPreview={(file) => setPreviewFile(file)}
                onShare={(file) => setShareFile(file)}
                onDelete={handleDeleteFile}
                onTogglePermission={handleTogglePermission}
                currentUser={currentUser}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="animate-fadeIn">
              <SettingsTab 
                onSettingsSaved={handleSyncAll}
                currentUser={currentUser}
              />
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="animate-fadeIn">
              <ActivityLogs logs={logs} />
            </div>
          )}

        </main>

      </div>

      {/* Lightbox / View Preview Dialog */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {/* Link Sharing Modal */}
      {shareFile && (
        <ShareModal
          file={shareFile}
          onClose={() => setShareFile(null)}
        />
      )}

      {/* Footer copyright */}
      <footer className="bg-white border-t border-gray-100 py-6 text-center text-xs text-gray-400 font-medium">
        <p>CloudBox Cloud-Integrated File Storage System • Securely Sandboxed Preview</p>
      </footer>
    </div>
  );
}
