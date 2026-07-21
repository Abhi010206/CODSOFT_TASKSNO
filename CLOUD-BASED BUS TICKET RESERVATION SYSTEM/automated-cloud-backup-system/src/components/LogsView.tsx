import React, { useState } from 'react';
import { 
  Terminal, Search, Trash2, Copy, Check, Download, AlertTriangle, 
  Info, CheckSquare, RefreshCw, XCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { LogEntry, ServerState } from '../types';

interface LogsViewProps {
  state: ServerState;
  onClearLogs: () => Promise<void>;
  loading: boolean;
  isDark: boolean;
  onShowToast: (text: string, type: 'success' | 'warn' | 'error' | 'info') => void;
}

export function LogsView({
  state,
  onClearLogs,
  loading,
  isDark,
  onShowToast
}: LogsViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'info' | 'success' | 'warn' | 'error'>('all');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyLogs = () => {
    const logText = state.logs
      .map(l => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
      .join('\n');
    navigator.clipboard.writeText(logText);
    setCopied(true);
    onShowToast('Copied all terminal output logs to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredLogs = state.logs.filter((log) => {
    const matchesSearch = log.message.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          log.level.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  return (
    <div className="space-y-6 animate-fadeIn" id="logs-view">
      {/* Search and control bar */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
          isDark ? 'bg-[#121826] border-slate-850' : 'bg-white border-slate-200/80 shadow-xs'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          {/* Search box */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search activity output..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`text-xs pl-9 pr-3 py-2.5 rounded-xl border focus:outline-hidden w-full sm:w-56 transition-all ${
                isDark 
                  ? 'bg-slate-800 border-slate-700 text-slate-250 focus:border-indigo-500' 
                  : 'bg-slate-50 border-slate-200 text-slate-750 focus:border-indigo-400'
              }`}
            />
          </div>

          {/* Level Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(['all', 'info', 'success', 'warn', 'error'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-750'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={handleCopyLogs}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDark 
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Output
          </button>

          <button
            onClick={() => {
              onClearLogs();
              onShowToast('Cleared terminal event archives.', 'warn');
            }}
            disabled={loading}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:shadow-rose-500/10 transition-all cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Wipe Logs
          </button>
        </div>
      </motion.div>

      {/* Terminal View */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-900 bg-slate-950 p-5 shadow-2xl font-mono text-xs text-slate-350 space-y-2 h-[450px] overflow-y-auto scrollbar-thin"
      >
        {/* Terminal Header */}
        <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4 shrink-0 text-[10px] uppercase text-slate-500 tracking-wider">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="ml-2 font-bold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              SaaS COORDINATOR SYSTEM TELEMETRY
            </span>
          </div>
          <span>Active Tunnel Connection: Live</span>
        </div>

        {/* Log Entries */}
        <div className="space-y-1.5">
          {filteredLogs.map((log) => {
            const dateStr = new Date(log.timestamp).toISOString();
            let levelColor = 'text-blue-400';
            let icon = '[INFO]';
            
            if (log.level === 'success') {
              levelColor = 'text-emerald-400';
              icon = '[SUCCESS]';
            } else if (log.level === 'warn') {
              levelColor = 'text-amber-400';
              icon = '[WARN]';
            } else if (log.level === 'error') {
              levelColor = 'text-rose-400 font-bold';
              icon = '[CRITICAL]';
            }

            return (
              <div key={log.id} className="hover:bg-slate-900/40 p-1 rounded-sm flex items-start gap-3 transition-colors break-all leading-relaxed">
                <span className="text-slate-600 select-none shrink-0">{dateStr}</span>
                <span className={`${levelColor} font-bold shrink-0`}>{icon}</span>
                <span className="text-slate-200">{log.message}</span>
              </div>
            );
          })}

          {filteredLogs.length === 0 && (
            <div className="text-center py-24 text-slate-500">
              No telemetry events detected matching filter criteria.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
