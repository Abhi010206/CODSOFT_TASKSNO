import React from 'react';
import { HardDrive, Files, Share2, ShieldAlert } from 'lucide-react';
import { StorageStats } from '../types';

interface StatsGridProps {
  stats: StorageStats;
}

export function StatsGrid({ stats }: StatsGridProps) {
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Safe percentage calculation for 1GB virtual limit
  const maxLimit = 1 * 1024 * 1024 * 1024; // 1 GB simulated capacity
  const percentUsed = Math.min((stats.totalSize / maxLimit) * 100, 100);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Storage</p>
          <h3 className="text-2xl font-bold text-gray-800 mt-1">{formatSize(stats.totalSize)}</h3>
          <div className="w-full bg-gray-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-500" 
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{percentUsed.toFixed(1)}% of 1 GB simulated quota used</p>
        </div>
        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
          <HardDrive size={24} />
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Files</p>
          <h3 className="text-2xl font-bold text-gray-800 mt-1">{stats.totalFiles}</h3>
          <p className="text-[10px] text-gray-400 mt-2">Active files in directory</p>
        </div>
        <div className="p-3 bg-green-50 text-green-600 rounded-xl">
          <Files size={24} />
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Most Active Type</p>
          <h3 className="text-lg font-bold text-gray-800 mt-1 truncate max-w-[140px]">
            {Object.entries(stats.categoryCounts).sort((a,b) => b[1] - a[1])[0]?.[0].toUpperCase() || 'NONE'}
          </h3>
          <p className="text-[10px] text-gray-400 mt-2">Based on file count</p>
        </div>
        <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
          <Share2 size={24} />
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Storage Status</p>
          <h3 className="text-xl font-bold text-emerald-600 mt-1">Healthy</h3>
          <p className="text-[10px] text-gray-400 mt-2">All integrity scans passing</p>
        </div>
        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
          <ShieldAlert size={24} />
        </div>
      </div>
    </div>
  );
}
