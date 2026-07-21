import React, { useState } from 'react';
import { 
  FileText, Image, Video, Music, Archive, File, 
  Lock, Globe, MoreVertical, Eye, Share2, Download, Trash2,
  Grid, List, Search, Loader2
} from 'lucide-react';
import { FileRecord, FileCategory } from '../types';

interface FileBrowserProps {
  files: FileRecord[];
  isLoading: boolean;
  onRefresh: () => void;
  onPreview: (file: FileRecord) => void;
  onShare: (file: FileRecord) => void;
  onDelete: (id: string) => void;
  onTogglePermission: (id: string, isPublic: boolean) => void;
  currentUser: { id: string; email: string; role: string } | null;
}

export function FileBrowser({
  files,
  isLoading,
  onRefresh,
  onPreview,
  onShare,
  onDelete,
  onTogglePermission,
  currentUser
}: FileBrowserProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getCategoryIcon = (category: FileCategory) => {
    switch (category) {
      case 'document': return <FileText size={18} className="text-blue-500" />;
      case 'image': return <Image size={18} className="text-pink-500" />;
      case 'video': return <Video size={18} className="text-purple-500" />;
      case 'audio': return <Music size={18} className="text-emerald-500" />;
      case 'archive': return <Archive size={18} className="text-amber-500" />;
      default: return <File size={18} className="text-gray-500" />;
    }
  };

  const getCategoryBg = (category: FileCategory) => {
    switch (category) {
      case 'document': return 'bg-blue-50';
      case 'image': return 'bg-pink-50';
      case 'video': return 'bg-purple-50';
      case 'audio': return 'bg-emerald-50';
      case 'archive': return 'bg-amber-50';
      default: return 'bg-gray-50';
    }
  };

  const isOwner = (file: FileRecord) => {
    return currentUser?.id === file.ownerId;
  };

  const triggerDownload = (file: FileRecord) => {
    // Standard direct browser download
    window.open(`/api/files/download/${file.id}`, '_blank');
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-gray-800 text-lg">My Cloud Directory</h3>
          <p className="text-xs text-gray-400 mt-1">Manage files, configure share permissions, and track downloads.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-gray-50 p-0.5 rounded-lg border border-gray-100 flex">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-xs text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
              title="List View"
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-xs text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
              title="Grid View"
            >
              <Grid size={16} />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Loader2 className="animate-spin text-blue-500 mb-3" size={32} />
          <p className="text-sm text-gray-500 font-medium">Querying secure cloud database...</p>
        </div>
      ) : files.length === 0 ? (
        <div className="py-20 text-center">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400 border border-gray-100">
            <File size={28} />
          </div>
          <h4 className="text-gray-700 font-semibold text-base">No Files Found</h4>
          <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">Upload documents or toggle search parameters to populate your directory.</p>
        </div>
      ) : viewMode === 'list' ? (
        /* List View */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-3.5 px-5">Name</th>
                <th className="py-3.5 px-4">Size</th>
                <th className="py-3.5 px-4">Owner</th>
                <th className="py-3.5 px-4">Access Status</th>
                <th className="py-3.5 px-4">Downloads</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {files.map(file => {
                const owned = isOwner(file);
                return (
                  <tr key={file.id} className="hover:bg-gray-50/50 transition-colors text-sm text-gray-700">
                    <td className="py-3 px-5 flex items-center gap-3">
                      <div className={`p-2 rounded-xl ${getCategoryBg(file.category)}`}>
                        {getCategoryIcon(file.category)}
                      </div>
                      <div className="min-w-0 max-w-[200px] md:max-w-[320px]">
                        <p className="font-semibold text-gray-800 truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wide font-mono">
                          {file.mimeType.split('/')[1] || 'Unknown'} • {new Date(file.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-gray-500 font-mono">
                      {formatSize(file.size)}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-500 truncate max-w-[120px]">
                      {owned ? (
                        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 font-medium px-2 py-0.5 rounded-full text-[10px]">
                          Mine
                        </span>
                      ) : (
                        <span className="text-gray-600 font-medium text-[11px] bg-gray-100 px-2 py-0.5 rounded-full" title={file.ownerEmail}>
                          {file.ownerEmail.split('@')[0]}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {owned ? (
                        <button
                          onClick={() => onTogglePermission(file.id, !file.isPublic)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium transition-colors cursor-pointer border ${
                            file.isPublic 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100/70' 
                              : 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100/70'
                          }`}
                          title="Click to toggle access permission"
                        >
                          {file.isPublic ? <Globe size={12} /> : <Lock size={12} />}
                          <span>{file.isPublic ? 'Public' : 'Private'}</span>
                        </button>
                      ) : (
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                          file.isPublic 
                            ? 'bg-gray-50 text-gray-600 border-gray-100' 
                            : 'bg-amber-50/70 text-amber-600 border-amber-100/30'
                        }`}>
                          {file.isPublic ? <Globe size={12} /> : <Lock size={12} />}
                          <span>{file.isPublic ? 'Public' : 'Private'}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-gray-500 font-mono">
                      {file.downloadsCount || 0}
                    </td>
                    <td className="py-3 px-5 text-right relative">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onPreview(file)}
                          className="p-1.5 hover:bg-gray-100 text-gray-500 rounded-lg transition-colors cursor-pointer"
                          title="View / Preview File"
                        >
                          <Eye size={16} />
                        </button>

                        {file.isPublic && (
                          <button
                            onClick={() => onShare(file)}
                            className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors cursor-pointer"
                            title="Generate Shareable Link"
                          >
                            <Share2 size={16} />
                          </button>
                        )}

                        <button
                          onClick={() => triggerDownload(file)}
                          className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors cursor-pointer"
                          title="Download File"
                        >
                          <Download size={16} />
                        </button>

                        {(owned || currentUser?.role === 'admin') && (
                          <button
                            onClick={() => onDelete(file.id)}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                            title="Delete File"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Grid View */
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {files.map(file => {
            const owned = isOwner(file);
            return (
              <div 
                key={file.id} 
                className="bg-white border border-gray-100 hover:border-blue-200 rounded-xl p-4 transition-all hover:shadow-xs relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className={`p-2.5 rounded-xl ${getCategoryBg(file.category)}`}>
                      {getCategoryIcon(file.category)}
                    </div>
                    
                    <div className="flex items-center gap-1">
                      {owned ? (
                        <button
                          onClick={() => onTogglePermission(file.id, !file.isPublic)}
                          className={`p-1 rounded-md border text-[10px] font-semibold flex items-center gap-1 ${
                            file.isPublic 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100' 
                              : 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100'
                          }`}
                          title="Toggle Access"
                        >
                          {file.isPublic ? <Globe size={11} /> : <Lock size={11} />}
                        </button>
                      ) : (
                        <span className="p-1 rounded-md border text-[10px] font-semibold text-gray-500 bg-gray-50 border-gray-100">
                          {file.isPublic ? <Globe size={11} /> : <Lock size={11} />}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-semibold text-gray-800 truncate text-sm" title={file.name}>
                    {file.name}
                  </p>
                  
                  <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1 font-mono">
                    <span>{formatSize(file.size)}</span>
                    <span>{new Date(file.uploadedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="border-t border-gray-50 pt-3 mt-4 flex items-center justify-between">
                  <span className="text-[10px] text-gray-400">
                    {owned ? (
                      <span className="text-blue-600 font-semibold">Mine</span>
                    ) : (
                      <span className="truncate max-w-[80px]" title={file.ownerEmail}>
                        {file.ownerEmail.split('@')[0]}
                      </span>
                    )}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onPreview(file)}
                      className="p-1 text-gray-500 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                      title="Preview"
                    >
                      <Eye size={14} />
                    </button>
                    {file.isPublic && (
                      <button
                        onClick={() => onShare(file)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        title="Share"
                      >
                        <Share2 size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => triggerDownload(file)}
                      className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                      title="Download"
                    >
                      <Download size={14} />
                    </button>
                    {(owned || currentUser?.role === 'admin') && (
                      <button
                        onClick={() => onDelete(file.id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
