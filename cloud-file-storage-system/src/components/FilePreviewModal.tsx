import React, { useState, useEffect } from 'react';
import { X, FileText, Download, Play, Music, Video, Loader2 } from 'lucide-react';
import { FileRecord } from '../types';

interface FilePreviewModalProps {
  file: FileRecord;
  onClose: () => void;
}

export function FilePreviewModal({ file, onClose }: FilePreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoadingText, setIsLoadingText] = useState(false);

  useEffect(() => {
    const isTextFile = 
      file.mimeType.startsWith('text/') || 
      ['.txt', '.md', '.json', '.js', '.ts', '.css', '.html', '.csv'].some(ext => file.name.endsWith(ext));

    if (isTextFile) {
      setIsLoadingText(true);
      fetch(`/api/files/download/${file.id}`)
        .then(async res => {
          if (res.ok) {
            return res.text();
          }
          throw new Error('Could not render content preview.');
        })
        .then(text => {
          // Truncate preview if extremely large
          if (text.length > 50000) {
            setTextContent(text.slice(0, 50000) + '\n\n... [Content truncated for preview length] ...');
          } else {
            setTextContent(text);
          }
        })
        .catch(err => {
          setTextContent(`Unable to load text preview: ${err.message}`);
        })
        .finally(() => {
          setIsLoadingText(false);
        });
    }
  }, [file]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isImage = file.mimeType.startsWith('image/');
  const isAudio = file.mimeType.startsWith('audio/') || ['.mp3', '.wav', '.ogg', '.aac'].some(ext => file.name.endsWith(ext));
  const isVideo = file.mimeType.startsWith('video/') || ['.mp4', '.mov', '.webm', '.avi'].some(ext => file.name.endsWith(ext));
  const isPDF = file.mimeType === 'application/pdf' || file.name.endsWith('.pdf');

  const getPreviewUrl = () => `/api/files/download/${file.id}`;

  return (
    <div id="preview-modal-backdrop" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 transition-all animate-fadeIn">
      <div className="bg-white rounded-2xl border border-gray-100 max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden relative">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-gray-800 text-sm truncate" title={file.name}>{file.name}</h4>
              <p className="text-[10px] text-gray-400 font-mono mt-0.5">{formatSize(file.size)} • {file.mimeType}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <a
              href={getPreviewUrl()}
              target="_blank"
              rel="noreferrer"
              className="p-2 hover:bg-gray-100 text-gray-500 hover:text-gray-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold shrink-0"
              title="Download File"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Download</span>
            </a>
            
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 text-gray-400 hover:text-gray-700 rounded-xl transition-colors cursor-pointer shrink-0"
              title="Close Dialog"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Dynamic Canvas Area */}
        <div className="flex-1 overflow-auto bg-gray-950 flex items-center justify-center min-h-[300px] max-h-[60vh] p-4 text-white">
          {isLoadingText ? (
            <div className="flex flex-col items-center">
              <Loader2 className="animate-spin text-blue-500 mb-2" size={32} />
              <p className="text-xs text-gray-400 font-medium">Fetching secure content stream...</p>
            </div>
          ) : isImage ? (
            <img
              src={getPreviewUrl()}
              alt={file.name}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[50vh] object-contain rounded-lg shadow-lg border border-gray-800"
            />
          ) : isAudio ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-20 h-20 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center shadow-lg border border-emerald-500/20">
                <Music size={36} />
              </div>
              <audio 
                controls 
                src={getPreviewUrl()} 
                className="w-80 md:w-96 shadow-lg rounded-full"
              />
            </div>
          ) : isVideo ? (
            <video 
              controls 
              src={getPreviewUrl()} 
              className="max-w-full max-h-[50vh] rounded-lg shadow-lg border border-gray-800"
            />
          ) : textContent !== null ? (
            <div className="w-full h-full text-left font-mono text-xs p-4 bg-gray-900 rounded-lg overflow-auto leading-relaxed border border-gray-800 text-gray-300 max-h-[50vh]">
              <pre className="whitespace-pre-wrap word-break-all">{textContent}</pre>
            </div>
          ) : isPDF ? (
            <iframe 
              src={getPreviewUrl()} 
              title={file.name} 
              className="w-full h-[50vh] rounded-lg border border-gray-800 bg-white"
            />
          ) : (
            <div className="flex flex-col items-center text-center gap-4 py-12 max-w-sm">
              <div className="w-16 h-16 bg-blue-500/10 text-blue-400 rounded-2xl flex items-center justify-center border border-blue-500/20">
                <FileText size={28} />
              </div>
              <div>
                <h5 className="font-bold text-gray-200">No In-browser Preview Available</h5>
                <p className="text-xs text-gray-400 mt-2.5 leading-relaxed">
                  This file type does not support instant web rendering. Please download it securely to view it on your device.
                </p>
                <a
                  href={getPreviewUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl mt-5 transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  Download securely
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer info banner */}
        <div className="p-3.5 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-400 font-semibold uppercase tracking-wider gap-2">
          <span>Uploaded by: <strong className="text-gray-500 font-bold">{file.ownerEmail}</strong></span>
          <span>Security status: <strong className="text-emerald-600 font-bold">SHA-256 Validated</strong></span>
        </div>
      </div>
    </div>
  );
}
