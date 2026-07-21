import React, { useState, useRef } from 'react';
import { Upload, File, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface UploadZoneProps {
  onUploadSuccess: () => void;
  currentUser: { id: string; email: string; role: string } | null;
}

export function UploadZone({ onUploadSuccess, currentUser }: UploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const blockedExtensions = ['.exe', '.bat', '.cmd', '.sh', '.vbs', '.js', '.msi', '.scr', '.com', '.pif'];
  const maxLimit = 50 * 1024 * 1024; // 50MB

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const validateFile = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (blockedExtensions.includes(ext)) {
      setError(`Upload blocked: Executable file (${ext}) is banned for security.`);
      return false;
    }
    if (file.size > maxLimit) {
      setError('Upload blocked: File exceeds the maximum 50MB size limit.');
      return false;
    }
    return true;
  };

  const uploadFile = async (file: File) => {
    if (!validateFile(file)) return;

    setIsUploading(true);
    setError(null);
    setSuccess(null);
    setUploadProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadProgress(40);
      
      const response = await fetch('/api/files/upload', {
        method: 'POST',
        headers: currentUser ? {
          'x-user-id': currentUser.id,
          'x-user-email': currentUser.email,
          'x-user-role': currentUser.role
        } : {},
        body: formData,
      });

      setUploadProgress(80);

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server rejected file upload');
      }

      setUploadProgress(100);
      setSuccess(`"${file.name}" uploaded successfully!`);
      onUploadSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to upload file.');
    } finally {
      setIsUploading(false);
      setTimeout(() => {
        setUploadProgress(0);
      }, 1000);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const triggerInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="mb-6">
      <div
        id="upload-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerInput}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
          isDragActive
            ? 'border-blue-500 bg-blue-50/50 scale-[0.99]'
            : 'border-gray-250 bg-white hover:border-blue-400 hover:bg-gray-50/30'
        } relative overflow-hidden`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="flex flex-col items-center py-4">
            <Loader2 className="animate-spin text-blue-500 mb-3" size={32} />
            <p className="font-semibold text-gray-700">Uploading File...</p>
            <p className="text-xs text-gray-400 mt-1">Please keep this window open</p>
            <div className="w-64 bg-gray-100 h-1.5 rounded-full mt-4 overflow-hidden">
              <div 
                className="bg-blue-500 h-full rounded-full transition-all duration-300" 
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl mb-4">
              <Upload size={28} />
            </div>
            <h4 className="text-gray-800 font-semibold text-base">
              Drag & Drop files here, or <span className="text-blue-600 hover:underline">browse</span>
            </h4>
            <p className="text-xs text-gray-400 mt-2 max-w-md leading-relaxed">
              Supports documents, images, video, audio, and archives up to <strong className="text-gray-600 font-medium">50 MB</strong>. Executables and raw script files are strictly blocked.
            </p>
          </div>
        )}
      </div>

      {error && (
        <div id="upload-error-alert" className="mt-3 flex items-start gap-3 bg-red-50 text-red-700 p-4 rounded-xl border border-red-100 text-sm">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Upload Warning</p>
            <p className="mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div id="upload-success-alert" className="mt-3 flex items-start gap-3 bg-emerald-50 text-emerald-800 p-4 rounded-xl border border-emerald-100 text-sm">
          <CheckCircle2 className="shrink-0 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Success</p>
            <p className="mt-0.5 opacity-90">{success}</p>
          </div>
        </div>
      )}
    </div>
  );
}
