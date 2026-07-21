export interface BackupFile {
  path: string;
  content: string; // Plain text or base64
  size: number;
  updatedAt: string;
}

export interface RestorePoint {
  id: string;
  timestamp: string;
  compressed: boolean;
  originalSize: number;
  compressedSize: number;
  fileCount: number;
  files: { path: string; size: number }[];
  fileName: string;
  scheduleType: string;
}

export interface BackupConfig {
  schedule: 'manual' | '1min' | '5min' | 'hourly' | 'daily';
  compression: boolean;
  maxBackupsToKeep: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
}

export interface ServerState {
  config: BackupConfig;
  localFiles: BackupFile[];
  backups: RestorePoint[];
  logs: LogEntry[];
  nextBackupTime: string | null;
}
