import React, { useState } from 'react';
import { X, Link2, Copy, Check, Globe, HelpCircle } from 'lucide-react';
import { FileRecord } from '../types';

interface ShareModalProps {
  file: FileRecord;
  onClose: () => void;
}

export function ShareModal({ file, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  // Generate complete public URL
  const publicUrl = `${window.location.origin}/api/shared/${file.shareToken}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div id="share-modal-backdrop" className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 transition-all animate-fadeIn">
      <div className="bg-white rounded-2xl border border-gray-100 max-w-md w-full shadow-2xl overflow-hidden relative">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h4 className="font-bold text-gray-800 text-base flex items-center gap-2">
            <Globe className="text-emerald-500" size={18} />
            Generate Shareable Link
          </h4>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-150 text-gray-400 hover:text-gray-700 rounded-lg transition-colors cursor-pointer"
            title="Close Dialog"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100/50">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Selected Subject</p>
            <p className="font-bold text-gray-800 text-sm truncate mt-1">{file.name}</p>
            <p className="text-xs text-gray-400 mt-0.5 font-mono">Size: {parseFloat((file.size / (1024 * 1024)).toFixed(2))} MB</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Share Link</label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 px-3.5 py-2 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none bg-gray-50 text-gray-600 truncate select-all"
              />
              <button
                onClick={copyToClipboard}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0 ${
                  copied
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex gap-3 bg-amber-50/50 p-4 rounded-xl border border-amber-100 text-xs text-amber-800 leading-relaxed">
            <HelpCircle className="shrink-0 mt-0.5 text-amber-600" size={16} />
            <div>
              <p className="font-semibold">Public Access Information</p>
              <p className="mt-1 opacity-90">
                Anyone with this link will have direct read-only permission to download and view this file. You can revoke access at any time by toggling this file back to <strong className="font-semibold">Private</strong> inside your file grid.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-250 rounded-xl text-xs font-semibold text-gray-600 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
