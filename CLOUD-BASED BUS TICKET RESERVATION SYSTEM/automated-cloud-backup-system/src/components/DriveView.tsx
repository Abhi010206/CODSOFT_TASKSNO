import React, { useState } from 'react';
import { 
  FileText, HardDrive, Plus, Save, Trash2, Edit2, ChevronRight, 
  FileCode, Check, RefreshCw, Sparkles, FolderPlus, Search, MoreVertical,
  Download, Share2, CornerUpRight, Info, Eye, CheckSquare, Square, AlertCircle, FileLock
} from 'lucide-react';
import { motion } from 'motion/react';
import { BackupFile, ServerState } from '../types';

interface DriveViewProps {
  state: ServerState;
  onSaveFile: (filePath: string, content: string) => Promise<void>;
  onDeleteFile: (filePath: string) => Promise<void>;
  onSimulateActivity: () => Promise<void>;
  simulating: boolean;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function DriveView({
  state,
  onSaveFile,
  onDeleteFile,
  onSimulateActivity,
  simulating,
  isDark,
  onShowToast
}: DriveViewProps) {
  const [selectedFile, setSelectedFile] = useState<BackupFile | null>(state.localFiles[0] || null);
  const [editorContent, setEditorContent] = useState<string>('');
  const [newFileName, setNewFileName] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Backup Inclusion state
  const [includedCategories, setIncludedCategories] = useState({
    documents: true,
    pictures: true,
    code: true,
    temp: false,
    cache: false
  });

  // Active file menu dropdown
  const [activeMenuFile, setActiveMenuFile] = useState<string | null>(null);

  // Sync selected file
  React.useEffect(() => {
    if (selectedFile) {
      const updated = state.localFiles.find(f => f.path === selectedFile.path);
      if (updated && !hasChanges) {
        setSelectedFile(updated);
        setEditorContent(updated.content);
      }
    } else if (state.localFiles.length > 0) {
      setSelectedFile(state.localFiles[0]);
      setEditorContent(state.localFiles[0].content);
    }
  }, [state.localFiles, selectedFile?.path, hasChanges]);

  const handleSelectFile = (file: BackupFile) => {
    setSelectedFile(file);
    setEditorContent(file.content);
    setHasChanges(false);
    setIsCreating(false);
  };

  const handleSave = async () => {
    if (!selectedFile) return;
    setSaving(true);
    await onSaveFile(selectedFile.path, editorContent);
    setHasChanges(false);
    setSaving(false);
    onShowToast(`Saved file "${selectedFile.path}" successfully.`, 'success');
  };

  const handleDelete = async (filePath: string) => {
    await onDeleteFile(filePath);
    if (selectedFile?.path === filePath) {
      setSelectedFile(null);
      setEditorContent('');
    }
    setHasChanges(false);
    onShowToast(`Deleted file "${filePath}" from local storage.`, 'warn');
  };

  const handleCreateInit = () => {
    setIsCreating(true);
    setNewFileName('');
    setEditorContent('');
    setHasChanges(false);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    
    const normalizedPath = newFileName.trim().replace(/^[\/\\]/, '');
    setSaving(true);
    
    const defaultContent = normalizedPath.endsWith('.json') 
      ? '{\n  "status": "new"\n}' 
      : `// New content for ${normalizedPath}\n`;

    await onSaveFile(normalizedPath, editorContent || defaultContent);
    
    const newFileObj: BackupFile = {
      path: normalizedPath,
      content: editorContent || defaultContent,
      size: (editorContent || defaultContent).length,
      updatedAt: new Date().toISOString()
    };

    setSelectedFile(newFileObj);
    setEditorContent(newFileObj.content);
    setHasChanges(false);
    setIsCreating(false);
    setSaving(false);
    onShowToast(`Created file "${normalizedPath}" successfully.`, 'success');
  };

  // Helper file icons
  const getFileIcon = (filePath: string) => {
    if (filePath.endsWith('.json')) return <FileCode className="w-4 h-4 text-amber-500" />;
    if (filePath.endsWith('.md')) return <FileText className="w-4 h-4 text-emerald-500" />;
    if (filePath.endsWith('.js') || filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
      return <FileCode className="w-4 h-4 text-indigo-500" />;
    }
    if (filePath.endsWith('.pdf')) return <FileText className="w-4 h-4 text-rose-500" />;
    if (filePath.endsWith('.jpg') || filePath.endsWith('.png') || filePath.endsWith('.svg')) {
      return <FileText className="w-4 h-4 text-cyan-500" />;
    }
    return <FileText className="w-4 h-4 text-slate-400" />;
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    return (bytes / 1024).toFixed(2) + ' KB';
  };

  // Filtered files according to search
  const filteredFiles = state.localFiles.filter(f => 
    f.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" id="drive-view">
      
      {/* File Backup Inclusion Browser */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-5 rounded-2xl border ${
          isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
        }`}
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div>
            <h3 className={`font-bold text-xs tracking-wider uppercase ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              File Backup Inclusion Rules
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Specify active directory classes to synchronize to the cloud vaults.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onSimulateActivity}
              disabled={simulating}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:shadow-amber-500/10 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Simulate Active Disk IO
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Documents */}
          <button
            onClick={() => {
              setIncludedCategories(prev => ({ ...prev, documents: !prev.documents }));
              onShowToast(`${!includedCategories.documents ? 'Included' : 'Excluded'} document formats from backup`, 'info');
            }}
            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
              includedCategories.documents 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold' 
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs block">Documents</span>
              <span className="text-[10px] opacity-75 truncate block mt-0.5">.txt, .pdf, .md</span>
            </div>
            {includedCategories.documents ? <CheckSquare className="w-4 h-4 shrink-0 text-indigo-500" /> : <Square className="w-4 h-4 shrink-0" />}
          </button>

          {/* Pictures */}
          <button
            onClick={() => {
              setIncludedCategories(prev => ({ ...prev, pictures: !prev.pictures }));
              onShowToast(`${!includedCategories.pictures ? 'Included' : 'Excluded'} graphic elements from backup`, 'info');
            }}
            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
              includedCategories.pictures 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold' 
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs block">Pictures</span>
              <span className="text-[10px] opacity-75 truncate block mt-0.5">.jpg, .png, .svg</span>
            </div>
            {includedCategories.pictures ? <CheckSquare className="w-4 h-4 shrink-0 text-indigo-500" /> : <Square className="w-4 h-4 shrink-0" />}
          </button>

          {/* Source Code */}
          <button
            onClick={() => {
              setIncludedCategories(prev => ({ ...prev, code: !prev.code }));
              onShowToast(`${!includedCategories.code ? 'Included' : 'Excluded'} source bundles from backup`, 'info');
            }}
            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
              includedCategories.code 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold' 
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs block">Source Code</span>
              <span className="text-[10px] opacity-75 truncate block mt-0.5">.js, .ts, .json</span>
            </div>
            {includedCategories.code ? <CheckSquare className="w-4 h-4 shrink-0 text-indigo-500" /> : <Square className="w-4 h-4 shrink-0" />}
          </button>

          {/* Temp Files */}
          <button
            onClick={() => {
              setIncludedCategories(prev => ({ ...prev, temp: !prev.temp }));
              onShowToast(`${!includedCategories.temp ? 'Included' : 'Excluded'} temporary file types`, 'info');
            }}
            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
              includedCategories.temp 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold' 
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs block">Temp Files</span>
              <span className="text-[10px] opacity-75 truncate block mt-0.5">~*, .tmp, .bak</span>
            </div>
            {includedCategories.temp ? <CheckSquare className="w-4 h-4 shrink-0 text-indigo-500" /> : <Square className="w-4 h-4 shrink-0" />}
          </button>

          {/* Cache Folder */}
          <button
            onClick={() => {
              setIncludedCategories(prev => ({ ...prev, cache: !prev.cache }));
              onShowToast(`${!includedCategories.cache ? 'Included' : 'Excluded'} system cached elements`, 'info');
            }}
            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
              includedCategories.cache 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-semibold' 
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 hover:bg-slate-100/50'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs block">Cache Folder</span>
              <span className="text-[10px] opacity-75 truncate block mt-0.5">.cache, /tmp</span>
            </div>
            {includedCategories.cache ? <CheckSquare className="w-4 h-4 shrink-0 text-indigo-500" /> : <Square className="w-4 h-4 shrink-0" />}
          </button>
        </div>
      </motion.div>

      {/* Grid: File Navigator Left & Detailed preview or editor Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* File Navigator List (5cols) */}
        <motion.div 
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`p-5 rounded-2xl border ${
            isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
          } lg:col-span-5 h-[520px] flex flex-col`}
        >
          <div className="flex justify-between items-center mb-4 pb-2.5 border-b border-slate-150 dark:border-slate-850">
            <div className="flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-slate-400" />
              <span className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Workspace Directory
              </span>
            </div>

            <button
              onClick={handleCreateInit}
              title="Add File"
              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Search Drive */}
          <div className="relative mb-3.5">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search local directory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full text-xs pl-9 pr-3 py-2 rounded-xl border focus:outline-hidden ${
                isDark 
                  ? 'bg-slate-800 border-slate-700 text-slate-200 focus:border-indigo-500' 
                  : 'bg-slate-50 border-slate-150 text-slate-700 focus:border-indigo-400'
              }`}
            />
          </div>

          {/* Interactive list */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
            {filteredFiles.length === 0 ? (
              <div className="text-center py-24 text-xs text-slate-400">
                No local documents detected matching query.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = !isCreating && selectedFile?.path === file.path;
                const isMenuOpen = activeMenuFile === file.path;

                return (
                  <div
                    key={file.path}
                    onClick={() => handleSelectFile(file)}
                    className={`group w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-left text-xs transition-all relative cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                        : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">{getFileIcon(file.path)}</span>
                      <span className="truncate" title={file.path}>{file.path}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] font-mono ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {formatSize(file.size)}
                      </span>

                      {/* 3-dot dropdown menu */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuFile(isMenuOpen ? null : file.path);
                          }}
                          className={`p-1 rounded-md transition-colors ${
                            isSelected 
                              ? 'hover:bg-indigo-700 text-white' 
                              : 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 group-hover:opacity-100 opacity-80 sm:opacity-0'
                          }`}
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {/* Dropdown Options Box */}
                        {isMenuOpen && (
                          <div className={`absolute right-0 mt-1 w-32 rounded-lg border shadow-xl z-20 overflow-hidden text-xs py-1 ${
                            isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-150 text-slate-700'
                          }`}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuFile(null);
                                onShowToast(`Initiated sharing url copy for: ${file.path}`, 'success');
                              }}
                              className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white transition-colors flex items-center gap-1.5"
                            >
                              <Share2 className="w-3.5 h-3.5" /> Share Link
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuFile(null);
                                onShowToast(`Local download triggered for: ${file.path}`, 'success');
                              }}
                              className="w-full text-left px-3 py-1.5 hover:bg-indigo-600 hover:text-white transition-colors flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" /> Download
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuFile(null);
                                handleDelete(file.path);
                              }}
                              className="w-full text-left px-3 py-1.5 hover:bg-rose-600 hover:text-white text-rose-500 transition-colors flex items-center gap-1.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>

        {/* File Previewer & Metadata Editor Area (7cols) */}
        <motion.div 
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          className={`lg:col-span-7 h-[520px] flex flex-col`}
        >
          {isCreating ? (
            /* Create new document view */
            <form onSubmit={handleCreateSubmit} className={`flex-1 flex flex-col rounded-2xl border h-full overflow-hidden ${
              isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
            }`}>
              <div className="p-4 border-b border-slate-150 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    NEW FILE RELATIVE PATH
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. documentation.txt or index.json"
                    value={newFileName}
                    onChange={(e) => {
                      setNewFileName(e.target.value);
                      setHasChanges(true);
                    }}
                    required
                    className={`w-full px-3 py-2 text-xs font-mono rounded-lg border focus:outline-hidden ${
                      isDark 
                        ? 'bg-slate-800 border-slate-700 text-slate-200 focus:border-indigo-500' 
                        : 'bg-white border-slate-200 text-slate-850 focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setHasChanges(false);
                      if (state.localFiles.length > 0) {
                        setSelectedFile(state.localFiles[0]);
                        setEditorContent(state.localFiles[0].content);
                      }
                    }}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                      isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !newFileName.trim()}
                    className="px-4 py-2 text-xs text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create File
                  </button>
                </div>
              </div>

              <div className="flex-1 p-5 flex flex-col min-h-0">
                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  DOCUMENT RAW PAYLOAD
                </label>
                <textarea
                  value={editorContent}
                  onChange={(e) => setEditorContent(e.target.value)}
                  placeholder="Type sample text contents, configuration schemas, or notes here..."
                  className={`flex-1 p-4 rounded-xl border font-mono text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500 resize-none leading-relaxed ${
                    isDark ? 'bg-slate-800/40 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                />
              </div>
            </form>
          ) : selectedFile ? (
            /* Selected File metadata and preview container */
            <div className="flex flex-col md:flex-row gap-5 h-full">
              {/* Preview and Text Editor */}
              <div className={`flex-1 flex flex-col rounded-2xl border overflow-hidden ${
                isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
              }`}>
                {/* Editor Header Toolbar */}
                <div className="p-4 border-b border-slate-150 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0">{getFileIcon(selectedFile.path)}</span>
                      <h3 className={`font-bold font-mono text-xs truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`} title={selectedFile.path}>
                        {selectedFile.path}
                      </h3>
                      {hasChanges && (
                        <span className="bg-amber-500/20 text-amber-500 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                          Edited
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasChanges && (
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-3 py-1.5 text-xs text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Save Disk Changes
                      </button>
                    )}
                  </div>
                </div>

                {/* Text Area */}
                <div className="flex-1 p-4 flex flex-col min-h-0">
                  <textarea
                    value={editorContent}
                    onChange={(e) => {
                      setEditorContent(e.target.value);
                      setHasChanges(e.target.value !== selectedFile.content);
                    }}
                    className={`flex-1 p-4 rounded-xl border font-mono text-xs focus:outline-hidden resize-none leading-relaxed ${
                      isDark ? 'bg-slate-800/25 border-slate-750 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Sidebar File Information Panel */}
              <div className={`w-full md:w-56 p-5 rounded-2xl border flex flex-col justify-between ${
                isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
              }`}>
                <div>
                  <div className="flex items-center gap-1.5 text-slate-400 mb-4 pb-1 border-b border-slate-100 dark:border-slate-850">
                    <Info className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">File Metadata</span>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Name</span>
                      <strong className={`block truncate mt-0.5 font-mono ${isDark ? 'text-slate-200' : 'text-slate-800'}`} title={selectedFile.path}>
                        {selectedFile.path.split('/').pop()}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Type Format</span>
                      <strong className={`block mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {selectedFile.path.endsWith('.json') ? 'JSON Config' : selectedFile.path.endsWith('.md') ? 'Markdown Text' : 'Plain Text'}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Size</span>
                      <strong className={`block mt-0.5 font-mono ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {formatSize(selectedFile.size)}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Location</span>
                      <strong className="block mt-0.5 text-indigo-500 font-mono text-[10px] truncate">
                        /local/{selectedFile.path}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Last Edited</span>
                      <strong className={`block mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {new Date(selectedFile.updatedAt).toLocaleTimeString()}
                      </strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Privileges</span>
                      <strong className="block mt-0.5 text-emerald-500">
                        Admin / Read-Write
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-150 dark:border-slate-850 space-y-2">
                  <button
                    onClick={() => onShowToast(`Generated sharing link for: ${selectedFile.path}`, 'success')}
                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share Document
                  </button>
                  <button
                    onClick={() => handleDelete(selectedFile.path)}
                    className="w-full py-2 text-rose-600 hover:text-white hover:bg-rose-600 dark:text-rose-400 dark:hover:bg-rose-950/40 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Wipe Document
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Empty selection state */
            <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center rounded-2xl border ${
              isDark ? 'bg-[#121826] border-slate-850 text-slate-500' : 'bg-white border-slate-200/80 text-slate-400'
            }`}>
              <FileText className="w-12 h-12 text-slate-200 dark:text-slate-800 mb-3" />
              <h3 className={`font-semibold text-sm mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>No Document Selected</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-4">
                Select an existing document from the workspace list or create a brand new file payload to start editing.
              </p>
              <button
                onClick={handleCreateInit}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create First Document
              </button>
            </div>
          )}
        </motion.div>

      </div>

    </div>
  );
}
