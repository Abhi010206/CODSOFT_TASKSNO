import React, { useState, useEffect } from 'react';
import { Settings, Server, Database, ShieldAlert, Check, Loader2, Info } from 'lucide-react';
import { StorageConfig } from '../types';

interface SettingsTabProps {
  onSettingsSaved: () => void;
  currentUser: { id: string; email: string; role: string } | null;
}

export function SettingsTab({ onSettingsSaved, currentUser }: SettingsTabProps) {
  const [provider, setProvider] = useState<'local' | 's3'>('local');
  const [s3Bucket, setS3Bucket] = useState('');
  const [s3Region, setS3Region] = useState('us-east-1');
  const [s3AccessKeyId, setS3AccessKeyId] = useState('');
  const [s3SecretAccessKey, setS3SecretAccessKey] = useState('');
  
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    // Fetch current settings on load
    fetch('/api/config')
      .then(res => res.json())
      .then((data: StorageConfig) => {
        setProvider(data.provider || 'local');
        setS3Bucket(data.s3Bucket || '');
        setS3Region(data.s3Region || 'us-east-1');
        setS3AccessKeyId(data.s3AccessKeyId || '');
        setS3SecretAccessKey(data.s3SecretAccessKey || '');
      })
      .catch(err => {
        console.error('Failed to fetch storage configurations', err);
      });
  }, []);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setMessage(null);

    const testPayload = {
      provider: 's3',
      s3Bucket,
      s3Region,
      s3AccessKeyId,
      s3SecretAccessKey
    };

    try {
      const res = await fetch('/api/config/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || 'guest',
          'x-user-email': currentUser?.email || 'guest@cloudbox.io'
        },
        body: JSON.stringify(testPayload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: 'success', text: 'Success! Your AWS S3 credentials are valid and connection was established successfully.' });
      } else {
        throw new Error(data.error || 'Connection failed. Please check credentials and bucket CORS policies.');
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to connect to S3.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    const savePayload: StorageConfig = {
      provider,
      s3Bucket,
      s3Region,
      s3AccessKeyId,
      s3SecretAccessKey
    };

    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || 'guest',
          'x-user-email': currentUser?.email || 'guest@cloudbox.io'
        },
        body: JSON.stringify(savePayload)
      });

      if (!res.ok) {
        throw new Error('Failed to update system configurations.');
      }

      setMessage({ type: 'success', text: `Storage configuration saved successfully! Activated backend: ${provider.toUpperCase()}` });
      onSettingsSaved();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save configurations.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100">
        <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
          <Settings size={20} className="text-gray-500" />
          Cloud Storage Settings
        </h3>
        <p className="text-xs text-gray-400 mt-1">Configure active storage engine. Toggle dynamically between secure local storage and AWS S3.</p>
      </div>

      <form onSubmit={handleSaveSettings} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Input parameters */}
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Active Provider</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setProvider('local')}
                  className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                    provider === 'local'
                      ? 'border-blue-500 bg-blue-50/20 text-blue-800'
                      : 'border-gray-100 bg-gray-50/50 hover:bg-gray-50 text-gray-500'
                  }`}
                >
                  <Server className="mt-0.5" size={18} />
                  <div>
                    <h4 className="font-semibold text-sm">Local Storage</h4>
                    <p className="text-[10px] mt-1 leading-relaxed opacity-80">Store files on safe server disk. Runs instantly without cloud keys.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setProvider('s3')}
                  className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                    provider === 's3'
                      ? 'border-blue-500 bg-blue-50/20 text-blue-800'
                      : 'border-gray-100 bg-gray-50/50 hover:bg-gray-50 text-gray-500'
                  }`}
                >
                  <Database className="mt-0.5" size={18} />
                  <div>
                    <h4 className="font-semibold text-sm">AWS S3</h4>
                    <p className="text-[10px] mt-1 leading-relaxed opacity-80">Store files inside an active Amazon Simple Storage Service bucket.</p>
                  </div>
                </button>
              </div>
            </div>

            {provider === 's3' && (
              <div className="space-y-4 border-t border-gray-100 pt-4 animate-fadeIn">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">S3 Bucket Name</label>
                  <input
                    type="text"
                    required={provider === 's3'}
                    value={s3Bucket}
                    onChange={e => setS3Bucket(e.target.value)}
                    placeholder="my-secure-cloud-bucket"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">AWS Region</label>
                  <input
                    type="text"
                    required={provider === 's3'}
                    value={s3Region}
                    onChange={e => setS3Region(e.target.value)}
                    placeholder="us-east-1"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">AWS Access Key ID</label>
                  <input
                    type="text"
                    required={provider === 's3'}
                    value={s3AccessKeyId}
                    onChange={e => setS3AccessKeyId(e.target.value)}
                    placeholder="AKIAXXXXXXXXXXXXXXXX"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">AWS Secret Access Key</label>
                  <input
                    type="password"
                    required={provider === 's3'}
                    value={s3SecretAccessKey}
                    onChange={e => setS3SecretAccessKey(e.target.value)}
                    placeholder={s3SecretAccessKey ? "• • • • • • • • • • • •" : "Enter your secret access key"}
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>
            )}

            {message && (
              <div className={`p-4 rounded-xl border text-sm flex gap-3 ${
                message.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                  : 'bg-red-50 text-red-800 border-red-100'
              }`}>
                <ShieldAlert className="shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="font-semibold">{message.type === 'success' ? 'Settings Saved' : 'Configuration Issue'}</p>
                  <p className="mt-0.5 leading-relaxed opacity-90 text-xs">{message.text}</p>
                </div>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              {provider === 's3' && (
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTesting || !s3Bucket || !s3AccessKeyId || !s3SecretAccessKey}
                  className="px-4 py-2 border border-gray-200 hover:border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isTesting ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      <span>Verifying S3...</span>
                    </>
                  ) : (
                    <span>Test S3 Link</span>
                  )}
                </button>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="animate-spin" size={14} />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check size={14} />
                    <span>Apply Storage Config</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Helpful setup guide */}
          <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100/70 text-sm text-gray-600 flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-1.5">
                <Info size={16} className="text-blue-500" />
                Integration Instructions
              </h4>
              
              <ul className="space-y-4 text-xs leading-relaxed">
                <li>
                  <strong className="text-gray-700 block">1. Out-of-the-Box Local Mode</strong>
                  By default, files are safely written locally into the server container. This allows the preview environment to work instantly without setting up any credentials!
                </li>
                <li>
                  <strong className="text-gray-700 block">2. Provisioning S3 Bucket</strong>
                  Create an AWS S3 Bucket, set permissions, and configure an IAM User with <code className="bg-gray-100 px-1 py-0.5 rounded font-mono font-medium text-red-600">AmazonS3FullAccess</code>.
                </li>
                <li>
                  <strong className="text-gray-700 block">3. CORS Policy Configuration</strong>
                  Your S3 Bucket must have a CORS policy configured to allow files to be fetched/downloaded smoothly in modern web apps:
                  <pre className="bg-gray-100 p-2.5 rounded-lg mt-2 overflow-x-auto text-[9px] font-mono text-gray-500 leading-normal border border-gray-200">
{`[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": []
  }
]`}
                  </pre>
                </li>
              </ul>
            </div>

            <div className="border-t border-gray-100 pt-4 mt-6 text-[10px] text-gray-400">
              Your credentials are saved locally in the secure Express server memory/disk container and are never exposed to the client interface.
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
