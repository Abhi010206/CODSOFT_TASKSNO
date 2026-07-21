import React, { useState } from 'react';
import { History, Shield, Filter, Search } from 'lucide-react';
import { ActivityLog } from '../types';

interface ActivityLogsProps {
  logs: ActivityLog[];
}

export function ActivityLogs({ logs }: ActivityLogsProps) {
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const getActionBadge = (action: ActivityLog['action']) => {
    switch (action) {
      case 'upload':
        return <span className="bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-blue-100">UPLOAD</span>;
      case 'download':
        return <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-emerald-100">DOWNLOAD</span>;
      case 'delete':
        return <span className="bg-red-50 text-red-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-red-100">DELETE</span>;
      case 'permission_change':
        return <span className="bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-amber-100">ACCESS</span>;
      case 'share':
        return <span className="bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-indigo-100">SHARE</span>;
      default:
        return <span className="bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold">VIEW</span>;
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    const matchesSearch = log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.details.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesAction && matchesSearch;
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
            <History size={20} className="text-gray-500" />
            Security Audit Logs
          </h3>
          <p className="text-xs text-gray-400 mt-1">Real-time tracker monitoring file uploads, downloads, views, and structural state changes.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="Search audit trail..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-8 pr-3.5 py-1.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 w-44"
            />
          </div>

          <div className="flex items-center gap-1.5 border border-gray-200 rounded-xl px-2.5 py-1.5 bg-gray-50/30">
            <Filter size={12} className="text-gray-400" />
            <select
              value={actionFilter}
              onChange={e => setActionFilter(e.target.value)}
              className="text-xs font-semibold text-gray-600 bg-transparent focus:outline-none border-none p-0 cursor-pointer"
            >
              <option value="all">All Operations</option>
              <option value="upload">Uploads</option>
              <option value="download">Downloads</option>
              <option value="delete">Deletes</option>
              <option value="permission_change">Permissions</option>
            </select>
          </div>
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="py-16 text-center text-gray-400">
          <Shield size={36} className="mx-auto mb-3 opacity-30 text-gray-500" />
          <p className="text-sm font-medium">No log records match search filters.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Action</th>
                <th className="py-3.5 px-4">Subject Name</th>
                <th className="py-3.5 px-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-xs font-medium text-gray-600 font-sans">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 px-5 text-gray-400 font-mono">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-700">
                    {log.userEmail}
                  </td>
                  <td className="py-3 px-4">
                    {getActionBadge(log.action)}
                  </td>
                  <td className="py-3 px-4 truncate max-w-[150px] font-semibold text-gray-700" title={log.fileName}>
                    {log.fileName}
                  </td>
                  <td className="py-3 px-5 text-gray-500 italic max-w-[320px] truncate" title={log.details}>
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
