import express from 'express';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import { createServer as createViteServer } from 'vite';
import JSZip from 'jszip';
import { BackupConfig, BackupFile, RestorePoint, LogEntry, ServerState } from './src/types.js';

// Helper to handle JSZip ES6/CJS import quirks
const createZipInstance = (): JSZip => {
  if (typeof JSZip === 'function') {
    return new JSZip();
  }
  // @ts-ignore
  if (JSZip && typeof JSZip.default === 'function') {
    // @ts-ignore
    return new JSZip.default();
  }
  return new (JSZip as any)();
};

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Directories
const DATA_DIR = path.join(process.cwd(), 'data');
const LOCAL_MACHINE_DIR = path.join(DATA_DIR, 'local_machine');
const CLOUD_VAULT_DIR = path.join(DATA_DIR, 'cloud_vault');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

// Global timer state
let schedulerInterval: NodeJS.Timeout | null = null;
let nextScheduledBackupTime: number | null = null;

// Initialize folder structure and mock files
function initSystem() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_MACHINE_DIR)) {
    fs.mkdirSync(LOCAL_MACHINE_DIR, { recursive: true });
    // Prepopulate with mock files
    const mockFiles = [
      {
        path: 'project_notes.txt',
        content: '=== Automated Backup Project ===\n\nThis is a mock local file representing your workspace documents.\nYou can edit, rename, or delete this file to test the backup system.',
      },
      {
        path: 'src/config.json',
        content: '{\n  "appName": "Automated Cloud Backup",\n  "version": "1.0.0",\n  "environment": "production"\n}',
      },
      {
        path: 'todo.md',
        content: '# Todo List\n\n- [x] Configure cloud backup application\n- [ ] Write secure backup routines\n- [ ] Implement file compression\n- [ ] Schedule automated backups',
      },
    ];

    for (const f of mockFiles) {
      const fullPath = path.join(LOCAL_MACHINE_DIR, f.path);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, f.content, 'utf8');
    }
  }

  if (!fs.existsSync(CLOUD_VAULT_DIR)) {
    fs.mkdirSync(CLOUD_VAULT_DIR, { recursive: true });
  }

  if (!fs.existsSync(STATE_FILE)) {
    const defaultState: ServerState = {
      config: {
        schedule: 'manual',
        compression: true,
        maxBackupsToKeep: 5,
      },
      localFiles: [],
      backups: [],
      logs: [
        {
          id: 'log_' + Date.now() + '_init',
          timestamp: new Date().toISOString(),
          level: 'info',
          message: 'System initialized. Prepopulated mock local files.',
        },
      ],
      nextBackupTime: null,
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(defaultState, null, 2), 'utf8');
  }
}

// Load / Save State
function getState(): ServerState {
  try {
    if (!fs.existsSync(STATE_FILE)) {
      initSystem();
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const state = JSON.parse(raw) as ServerState;
    // Populate latest local files on disk
    state.localFiles = readLocalFilesFromDisk();
    state.nextBackupTime = nextScheduledBackupTime ? new Date(nextScheduledBackupTime).toISOString() : null;
    return state;
  } catch (err) {
    console.error('Error loading state:', err);
    return {
      config: { schedule: 'manual', compression: true, maxBackupsToKeep: 5 },
      localFiles: [],
      backups: [],
      logs: [{ id: 'err_' + Date.now(), timestamp: new Date().toISOString(), level: 'error', message: 'Failed to read state from disk.' }],
      nextBackupTime: null,
    };
  }
}

function saveState(state: ServerState) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving state:', err);
  }
}

function addLog(message: string, level: LogEntry['level'] = 'info') {
  const state = getState();
  const newLog: LogEntry = {
    id: 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  // Cap logs at 200 entries to prevent file bloating
  state.logs = [newLog, ...state.logs].slice(0, 200);
  saveState(state);
  console.log(`[${level.toUpperCase()}] ${message}`);
}

// Helper: read files recursively
function getFilesRecursively(dir: string, baseDir = dir): { path: string; fullPath: string; size: number; mtime: Date }[] {
  let results: { path: string; fullPath: string; size: number; mtime: Date }[] = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFilesRecursively(fullPath, baseDir));
    } else {
      const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/'); // normalize backslashes for cross-platform consistency
      results.push({
        path: relativePath,
        fullPath,
        size: stat.size,
        mtime: stat.mtime,
      });
    }
  }
  return results;
}

// Get virtual local files
function readLocalFilesFromDisk(): BackupFile[] {
  const files = getFilesRecursively(LOCAL_MACHINE_DIR);
  return files.map((f) => {
    try {
      const content = fs.readFileSync(f.fullPath, 'utf8');
      return {
        path: f.path,
        content,
        size: f.size,
        updatedAt: f.mtime.toISOString(),
      };
    } catch (err) {
      return {
        path: f.path,
        content: '[Binary or unreadable content]',
        size: f.size,
        updatedAt: f.mtime.toISOString(),
      };
    }
  });
}

// Trigger Backup
async function executeBackup(type: string): Promise<RestorePoint | null> {
  addLog(`Starting backup trigger (Type: ${type})...`, 'info');
  const state = getState();
  const localFiles = readLocalFilesFromDisk();

  if (localFiles.length === 0) {
    addLog('Backup skipped: No local files to back up.', 'warn');
    return null;
  }

  const backupId = 'bp_' + Date.now();
  const backupFilesMeta: { path: string; size: number }[] = [];
  let originalTotalSize = 0;

  const zip = createZipInstance();

  for (const file of localFiles) {
    zip.file(file.path, file.content);
    backupFilesMeta.push({ path: file.path, size: file.size });
    originalTotalSize += file.size;
  }

  const isCompressed = state.config.compression;
  const compressionOption = isCompressed ? 'DEFLATE' : 'STORE';
  
  try {
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: compressionOption,
      compressionOptions: {
        level: isCompressed ? 9 : undefined,
      },
    });

    const fileName = `${backupId}.zip`;
    const fullBackupPath = path.join(CLOUD_VAULT_DIR, fileName);
    fs.writeFileSync(fullBackupPath, buffer);

    const compressedSize = buffer.length;
    const ratio = originalTotalSize > 0 ? ((1 - compressedSize / originalTotalSize) * 100).toFixed(1) : '0';

    const newBackup: RestorePoint = {
      id: backupId,
      timestamp: new Date().toISOString(),
      compressed: isCompressed,
      originalSize: originalTotalSize,
      compressedSize: compressedSize,
      fileCount: localFiles.length,
      files: backupFilesMeta,
      fileName,
      scheduleType: type,
    };

    state.backups = [newBackup, ...state.backups];
    saveState(state);

    addLog(
      `Backup completed successfully! Code: ${backupId}. Saved ${localFiles.length} files. Total size: ${(originalTotalSize / 1024).toFixed(2)} KB. Backup size: ${(compressedSize / 1024).toFixed(2)} KB (${ratio}% space saved).`,
      'success'
    );

    // Run purge if exceeding max backups
    cleanOldBackups(state.config.maxBackupsToKeep);

    return newBackup;
  } catch (err: any) {
    addLog(`Backup creation failed: ${err.message}`, 'error');
    return null;
  }
}

// Purge old backups
function cleanOldBackups(maxKeep: number) {
  const state = getState();
  if (state.backups.length <= maxKeep) return;

  addLog(`Enforcing retention limit: keeping only the last ${maxKeep} backups.`, 'info');
  const toKeep = state.backups.slice(0, maxKeep);
  const toDelete = state.backups.slice(maxKeep);

  for (const bp of toDelete) {
    const filePath = path.join(CLOUD_VAULT_DIR, bp.fileName);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
        addLog(`Deleted old backup archive file: ${bp.fileName}`, 'info');
      } catch (e: any) {
        addLog(`Error deleting archive file ${bp.fileName}: ${e.message}`, 'error');
      }
    }
  }

  state.backups = toKeep;
  saveState(state);
}

// Restore backup helper
async function performRestore(backupId: string, restoreOption: 'overwrite' | 'clean' | 'skip'): Promise<boolean> {
  addLog(`Initiating restore operation from point ${backupId} (Mode: ${restoreOption})...`, 'info');
  const state = getState();
  const bp = state.backups.find((b) => b.id === backupId);

  if (!bp) {
    addLog(`Restore failed: Restore point ${backupId} not found.`, 'error');
    return false;
  }

  const archivePath = path.join(CLOUD_VAULT_DIR, bp.fileName);
  if (!fs.existsSync(archivePath)) {
    addLog(`Restore failed: Backup file ${bp.fileName} is missing on server disk.`, 'error');
    return false;
  }

  try {
    const data = fs.readFileSync(archivePath);
    const zip = await JSZip.loadAsync(data);

    if (restoreOption === 'clean') {
      addLog('Clean restore selected. Purging current local directory before restore.', 'warn');
      // Delete everything recursively in LOCAL_MACHINE_DIR
      deleteFolderContents(LOCAL_MACHINE_DIR);
    }

    let filesRestored = 0;
    let filesSkipped = 0;

    // Use JSZip to traverse and extract files
    const zipFiles = Object.keys(zip.files);
    for (const relPath of zipFiles) {
      const zipEntry = zip.files[relPath];
      if (zipEntry.dir) continue; // skip directories

      const destPath = path.join(LOCAL_MACHINE_DIR, relPath);

      if (restoreOption === 'skip' && fs.existsSync(destPath)) {
        filesSkipped++;
        continue;
      }

      // Ensure directory exists
      fs.mkdirSync(path.dirname(destPath), { recursive: true });

      const content = await zipEntry.async('string');
      fs.writeFileSync(destPath, content, 'utf8');
      filesRestored++;
    }

    addLog(`Restore finalized. Restored files: ${filesRestored}, Skipped: ${filesSkipped}.`, 'success');
    return true;
  } catch (err: any) {
    addLog(`Restore failed during file extraction: ${err.message}`, 'error');
    return false;
  }
}

// Helper to clean folder contents but keep the folder itself
function deleteFolderContents(dir: string) {
  if (!fs.existsSync(dir)) return;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(fullPath);
    }
  }
}

// Scheduler logic
function startBackupScheduler() {
  const state = getState();
  const scheduleType = state.config.schedule;

  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }

  if (scheduleType === 'manual') {
    nextScheduledBackupTime = null;
    addLog('Backup schedule updated to: Manual backups only.', 'info');
    return;
  }

  let ms = 0;
  switch (scheduleType) {
    case '1min':
      ms = 60 * 1000;
      break;
    case '5min':
      ms = 5 * 60 * 1000;
      break;
    case 'hourly':
      ms = 60 * 60 * 1000;
      break;
    case 'daily':
      ms = 24 * 60 * 60 * 1000;
      break;
  }

  nextScheduledBackupTime = Date.now() + ms;
  addLog(`Backup schedule set to: [${scheduleType}]. Next automated backup scheduled in ${Math.round(ms / 1000)}s.`, 'info');

  schedulerInterval = setInterval(async () => {
    addLog(`[Scheduler] Commencing automated scheduled backup...`, 'info');
    await executeBackup(`scheduled_${scheduleType}`);
    // Update next time
    nextScheduledBackupTime = Date.now() + ms;
  }, ms);
}

// Initialize on boot
initSystem();
startBackupScheduler();

// API Endpoints

// Get current state
app.get('/api/state', (req, res) => {
  res.json(getState());
});

// Update configuration
app.post('/api/config', (req, res) => {
  const { schedule, compression, maxBackupsToKeep } = req.body;
  const state = getState();

  const prevSchedule = state.config.schedule;
  
  state.config.schedule = schedule ?? state.config.schedule;
  state.config.compression = compression !== undefined ? compression : state.config.compression;
  state.config.maxBackupsToKeep = typeof maxBackupsToKeep === 'number' ? maxBackupsToKeep : state.config.maxBackupsToKeep;

  saveState(state);
  addLog(`Configuration updated. Compression: ${state.config.compression}, Max Backups: ${state.config.maxBackupsToKeep}, Schedule: ${state.config.schedule}`, 'info');

  if (prevSchedule !== state.config.schedule) {
    startBackupScheduler();
  }

  res.json(getState());
});

// Trigger backup manually
app.post('/api/backup/trigger', async (req, res) => {
  const result = await executeBackup('manual');
  if (result) {
    res.json({ success: true, backup: result, state: getState() });
  } else {
    res.status(500).json({ success: false, error: 'Backup failed or directory empty.' });
  }
});

// Restore backup
app.post('/api/backup/restore', async (req, res) => {
  const { backupId, restoreOption } = req.body;
  if (!backupId || !restoreOption) {
    return res.status(400).json({ success: false, error: 'Missing backupId or restoreOption' });
  }

  const success = await performRestore(backupId, restoreOption);
  if (success) {
    res.json({ success: true, state: getState() });
  } else {
    res.status(500).json({ success: false, error: 'Restore execution failed.' });
  }
});

// Delete specific backup
app.delete('/api/backup/:id', (req, res) => {
  const { id } = req.params;
  const state = getState();
  const index = state.backups.findIndex((b) => b.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Restore point not found.' });
  }

  const bp = state.backups[index];
  const filePath = path.join(CLOUD_VAULT_DIR, bp.fileName);

  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      addLog(`Backup file deleted from cloud storage vault: ${bp.fileName}`, 'info');
    } catch (err: any) {
      addLog(`Error deleting archive file: ${err.message}`, 'error');
    }
  }

  state.backups.splice(index, 1);
  saveState(state);
  addLog(`Removed restore point ${id} from backup history.`, 'success');

  res.json(getState());
});

// Get file contents (for virtual editor)
app.get('/api/local-file', (req, res) => {
  const { filePath } = req.query;
  if (!filePath || typeof filePath !== 'string') {
    return res.status(400).json({ error: 'Missing file path query parameter' });
  }

  const safePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(LOCAL_MACHINE_DIR, safePath);

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    res.json({ path: safePath, content });
  } catch (err: any) {
    res.status(500).json({ error: 'Error reading file: ' + err.message });
  }
});

// Save or create virtual local file
app.post('/api/local-file/save', (req, res) => {
  const { filePath, content } = req.body;
  if (!filePath || content === undefined) {
    return res.status(400).json({ error: 'Missing filePath or content' });
  }

  const safePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(LOCAL_MACHINE_DIR, safePath);

  try {
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
    addLog(`Saved/Updated virtual file: ${safePath} (${content.length} characters)`, 'info');
    res.json({ success: true, state: getState() });
  } catch (err: any) {
    addLog(`Failed to save virtual file ${safePath}: ${err.message}`, 'error');
    res.status(500).json({ error: 'Error writing file: ' + err.message });
  }
});

// Delete virtual local file
app.post('/api/local-file/delete', (req, res) => {
  const { filePath } = req.body;
  if (!filePath) {
    return res.status(400).json({ error: 'Missing filePath' });
  }

  const safePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(LOCAL_MACHINE_DIR, safePath);

  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    fs.unlinkSync(fullPath);
    addLog(`Deleted virtual file from local machine: ${safePath}`, 'info');

    // Clean empty parent directories recursively
    let parentDir = path.dirname(fullPath);
    while (parentDir !== LOCAL_MACHINE_DIR) {
      if (fs.readdirSync(parentDir).length === 0) {
        fs.rmdirSync(parentDir);
        parentDir = path.dirname(parentDir);
      } else {
        break;
      }
    }

    res.json({ success: true, state: getState() });
  } catch (err: any) {
    addLog(`Failed to delete virtual file ${safePath}: ${err.message}`, 'error');
    res.status(500).json({ error: 'Error deleting file: ' + err.message });
  }
});

// Simulate random file modifications or additions
app.post('/api/local-file/simulate', (req, res) => {
  const sampleFiles = [
    { name: 'src/components/UserAuth.tsx', content: '// Simulated User Auth code\nexport const Auth = () => {\n  return <div>Login with Google</div>;\n};' },
    { name: 'styles/global.css', content: '/* Automated styling modifications */\nbody { font-family: "Inter", sans-serif; background: #fafafa; }' },
    { name: 'assets/logo.svg', content: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#2563eb" /></svg>' },
    { name: 'logs/server_activity.log', content: 'INFO 2026-07-21 Connection established.\nWARN 2026-07-21 High API latency detected.' },
    { name: 'package.json', content: '{\n  "dependencies": {\n    "express": "^4.21.2"\n  }\n}' },
  ];

  const randomIdx = Math.floor(Math.random() * sampleFiles.length);
  const target = sampleFiles[randomIdx];
  const actionType = Math.random() > 0.4 ? 'modify' : 'create';

  const fullPath = path.join(LOCAL_MACHINE_DIR, target.name);
  const isExisting = fs.existsSync(fullPath);

  try {
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    
    let actualContent = target.content;
    let desc = '';

    if (actionType === 'modify' && isExisting) {
      const currentContent = fs.readFileSync(fullPath, 'utf8');
      actualContent = currentContent + `\n// Appended modification at ${new Date().toLocaleTimeString()}`;
      desc = `modified local file '${target.name}'`;
    } else {
      desc = `created simulated file '${target.name}'`;
    }

    fs.writeFileSync(fullPath, actualContent, 'utf8');
    addLog(`Simulation action: ${desc}`, 'info');

    res.json({ success: true, description: desc, state: getState() });
  } catch (err: any) {
    addLog(`Simulation action failed: ${err.message}`, 'error');
    res.status(500).json({ error: 'Simulation failed: ' + err.message });
  }
});

// Clear all logs
app.post('/api/logs/clear', (req, res) => {
  const state = getState();
  state.logs = [
    {
      id: 'log_' + Date.now(),
      timestamp: new Date().toISOString(),
      level: 'info',
      message: 'System logs cleared by user.',
    }
  ];
  saveState(state);
  res.json(state);
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
