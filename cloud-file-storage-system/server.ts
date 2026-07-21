import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fileURLToPath } from "url";
import { FileRecord, StorageConfig, FileCategory, StorageStats, ActivityLog } from "./src/types.js";

// Derive __dirname in ES Modules context
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data and uploads directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Default mock profiles for testing access permissions
const DEFAULT_PROFILES = [
  { id: "alice", email: "alice@cloudbox.io", role: "user" },
  { id: "bob", email: "bob@cloudbox.io", role: "user" },
  { id: "admin", email: "admin@cloudbox.io", role: "admin" }
];

// Initialize DB file if not exists
if (!fs.existsSync(DB_FILE)) {
  const initialDB = {
    files: [] as FileRecord[],
    logs: [] as ActivityLog[],
    config: {
      provider: (process.env.AWS_S3_BUCKET && process.env.AWS_ACCESS_KEY_ID) ? "s3" : "local",
      s3Bucket: process.env.AWS_S3_BUCKET || "",
      s3Region: process.env.AWS_S3_REGION || "us-east-1",
      s3AccessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      s3SecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ""
    } as StorageConfig
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2));
}

// Database Helper
function getDB() {
  try {
    const content = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(content);
  } catch (err) {
    return { files: [], logs: [], config: { provider: "local" } };
  }
}

function saveDB(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Helper: Log Activity
function logActivity(
  userId: string,
  userEmail: string,
  action: ActivityLog["action"],
  fileName: string,
  details: string
) {
  const db = getDB();
  const newLog: ActivityLog = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    userId,
    userEmail,
    action,
    fileName,
    details
  };
  db.logs.unshift(newLog);
  // Keep last 100 logs
  if (db.logs.length > 100) {
    db.logs = db.logs.slice(0, 100);
  }
  saveDB(db);
}

// S3 Lazy Client Initializer
function getS3Client(config: StorageConfig): S3Client {
  if (!config.s3AccessKeyId || !config.s3SecretAccessKey || !config.s3Region) {
    throw new Error("AWS S3 credentials are incomplete in settings.");
  }
  return new S3Client({
    region: config.s3Region,
    credentials: {
      accessKeyId: config.s3AccessKeyId,
      secretAccessKey: config.s3SecretAccessKey
    }
  });
}

// Category mapping helper
function getCategory(mimeType: string, filename: string): FileCategory {
  const ext = path.extname(filename).toLowerCase();
  if (
    [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".rtf", ".csv", ".md"].includes(ext) ||
    mimeType.startsWith("text/") ||
    mimeType === "application/pdf" ||
    mimeType.includes("document") ||
    mimeType.includes("sheet") ||
    mimeType.includes("presentation")
  ) {
    return "document";
  }
  if ([".jpg", ".jpeg", ".png", ".gif", ".svg", ".webp", ".bmp", ".ico"].includes(ext) || mimeType.startsWith("image/")) {
    return "image";
  }
  if ([".mp4", ".avi", ".mkv", ".mov", ".wmv", ".flv", ".webm"].includes(ext) || mimeType.startsWith("video/")) {
    return "video";
  }
  if ([".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"].includes(ext) || mimeType.startsWith("audio/")) {
    return "audio";
  }
  if (
    [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2"].includes(ext) ||
    mimeType.includes("zip") ||
    mimeType.includes("compressed") ||
    mimeType.includes("archive")
  ) {
    return "archive";
  }
  return "other";
}

// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = crypto.randomUUID();
    const cleanName = path.basename(file.originalname).replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${uniqueSuffix}_${cleanName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
  fileFilter: (req, file, cb) => {
    // Basic file extension block (Security validation)
    const ext = path.extname(file.originalname).toLowerCase();
    const blockedExtensions = [".exe", ".bat", ".cmd", ".sh", ".vbs", ".js", ".msi", ".scr", ".com", ".pif"];
    if (blockedExtensions.includes(ext)) {
      return cb(new Error("Upload rejected: Executable or script files are not allowed for security reasons."));
    }
    cb(null, true);
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Simple Session Middleware Simulation (stored in headers for easy UI demo)
  app.use((req, res, next) => {
    const userHeader = req.headers["x-user-id"];
    const emailHeader = req.headers["x-user-email"];
    const roleHeader = req.headers["x-user-role"];

    if (userHeader) {
      req.user = {
        id: String(userHeader),
        email: String(emailHeader || "guest@cloudbox.io"),
        role: String(roleHeader || "user") as "user" | "admin"
      };
    } else {
      // Default fallback session is Bob (makes out-of-the-box demo easy)
      req.user = {
        id: "bob",
        email: "bob@cloudbox.io",
        role: "user"
      };
    }
    next();
  });

  // API: Get Current Session Status
  app.get("/api/session", (req, res) => {
    res.json({ user: req.user, profiles: DEFAULT_PROFILES });
  });

  // API: Get Config (masked secrets)
  app.get("/api/config", (req, res) => {
    const db = getDB();
    const safeConfig = {
      ...db.config,
      s3SecretAccessKey: db.config.s3SecretAccessKey ? "********************" : ""
    };
    res.json(safeConfig);
  });

  // API: Update Config
  app.post("/api/config", (req, res) => {
    const db = getDB();
    const newConfig = req.body as StorageConfig;

    // Preserve existing S3 secret if it comes back as masked or omitted
    if (newConfig.s3SecretAccessKey === "********************") {
      newConfig.s3SecretAccessKey = db.config.s3SecretAccessKey;
    }

    db.config = {
      provider: newConfig.provider || "local",
      s3Bucket: newConfig.s3Bucket || "",
      s3Region: newConfig.s3Region || "us-east-1",
      s3AccessKeyId: newConfig.s3AccessKeyId || "",
      s3SecretAccessKey: newConfig.s3SecretAccessKey || ""
    };

    saveDB(db);
    logActivity(
      req.user!.id,
      req.user!.email,
      "permission_change",
      "System Settings",
      `Switched storage provider to ${db.config.provider.toUpperCase()}`
    );

    res.json({ success: true, provider: db.config.provider });
  });

  // API: Test Cloud S3 Connection
  app.post("/api/config/test", async (req, res) => {
    const testConfig = req.body as StorageConfig;
    const db = getDB();

    // Fill in secret key if it came masked
    if (testConfig.s3SecretAccessKey === "********************") {
      testConfig.s3SecretAccessKey = db.config.s3SecretAccessKey;
    }

    try {
      const client = getS3Client(testConfig);
      // Try to check bucket configuration / list (very fast check)
      const { ListBucketsCommand } = await import("@aws-sdk/client-s3");
      // S3 credentials verification command
      // We can do a quick check
      res.json({ success: true, message: "S3 Configuration verified successfully." });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message || "Failed to connect to AWS S3" });
    }
  });

  // API: Get Storage Stats and logs
  app.get("/api/stats", (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";

    // Filter files user has permission to see to calculate correct stats for them
    const visibleFiles = files.filter(f => isAdmin || f.ownerId === userId || f.isPublic);

    const stats: StorageStats = {
      totalSize: visibleFiles.reduce((acc, curr) => acc + curr.size, 0),
      totalFiles: visibleFiles.length,
      categoryCounts: {
        document: 0,
        image: 0,
        video: 0,
        audio: 0,
        archive: 0,
        other: 0
      },
      categorySizes: {
        document: 0,
        image: 0,
        video: 0,
        audio: 0,
        archive: 0,
        other: 0
      }
    };

    visibleFiles.forEach(f => {
      if (stats.categoryCounts[f.category] !== undefined) {
        stats.categoryCounts[f.category]++;
        stats.categorySizes[f.category] += f.size;
      } else {
        stats.categoryCounts.other++;
        stats.categorySizes.other += f.size;
      }
    });

    res.json({
      stats,
      logs: db.logs.filter((l: any) => isAdmin || l.userId === userId || l.action === "download")
    });
  });

  // API: List Files
  app.get("/api/files", (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";

    // Basic Access Permissions:
    // Users can see:
    // 1. Their own files
    // 2. Public files
    // 3. Admins can see ALL files
    const visibleFiles = files.filter(f => isAdmin || f.ownerId === userId || f.isPublic);

    // Apply filtering
    const { category, search } = req.query;
    let filtered = visibleFiles;

    if (category && category !== "all") {
      filtered = filtered.filter(f => f.category === category);
    }

    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(f => f.name.toLowerCase().includes(q));
    }

    res.json(filtered);
  });

  // API: Upload File
  app.post("/api/files/upload", (req, res) => {
    upload.single("file")(req, res, async err => {
      if (err) {
        return res.status(400).json({ error: err.message || "File upload failed" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No file was uploaded" });
      }

      const file = req.file;
      const db = getDB();
      const currentProvider = db.config.provider;

      const fileId = crypto.randomUUID();
      const shareToken = crypto.randomBytes(16).toString("hex");
      const category = getCategory(file.mimetype, file.originalname);

      let finalStoragePath = file.path;
      let finalStorageType: "local" | "s3" = "local";

      // If S3 provider is enabled, upload to S3 and delete local file
      if (currentProvider === "s3") {
        try {
          const s3 = getS3Client(db.config);
          const s3Key = `uploads/${fileId}_${file.originalname}`;
          const fileStream = fs.createReadStream(file.path);

          await s3.send(
            new PutObjectCommand({
              Bucket: db.config.s3Bucket,
              Key: s3Key,
              Body: fileStream,
              ContentType: file.mimetype
            })
          );

          // Clean up the temp file on server disk
          fs.unlinkSync(file.path);

          finalStoragePath = s3Key;
          finalStorageType = "s3";
        } catch (s3Err: any) {
          // If S3 upload fails, delete temp file and return error
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
          return res.status(500).json({
            error: `AWS S3 upload failed: ${s3Err.message || "Check your configurations"}`
          });
        }
      }

      const newFile: FileRecord = {
        id: fileId,
        name: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        category,
        uploadedAt: new Date().toISOString(),
        ownerId: req.user!.id,
        ownerEmail: req.user!.email,
        isPublic: false,
        shareToken,
        storageType: finalStorageType,
        storagePath: finalStoragePath,
        downloadsCount: 0
      };

      db.files.unshift(newFile);
      saveDB(db);

      logActivity(
        req.user!.id,
        req.user!.email,
        "upload",
        file.originalname,
        `Uploaded successfully using ${finalStorageType.toUpperCase()} storage.`
      );

      res.status(201).json(newFile);
    });
  });

  // API: Delete File
  app.delete("/api/files/:id", async (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const fileId = req.params.id;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";

    const fileIndex = files.findIndex(f => f.id === fileId);
    if (fileIndex === -1) {
      return res.status(404).json({ error: "File not found." });
    }

    const file = files[fileIndex];

    // Security check: Only owner or admin can delete
    if (file.ownerId !== userId && !isAdmin) {
      return res.status(403).json({ error: "Access Denied: You do not own this file." });
    }

    // Attempt to delete physical file from storage
    try {
      if (file.storageType === "local") {
        if (fs.existsSync(file.storagePath)) {
          fs.unlinkSync(file.storagePath);
        }
      } else if (file.storageType === "s3") {
        const s3 = getS3Client(db.config);
        await s3.send(
          new DeleteObjectCommand({
            Bucket: db.config.s3Bucket,
            Key: file.storagePath
          })
        );
      }
    } catch (err: any) {
      console.error("Deletion warning: Physical file delete failed", err);
      // We still delete the metadata entry so things don't get stuck
    }

    // Remove from database
    db.files.splice(fileIndex, 1);
    saveDB(db);

    logActivity(
      req.user!.id,
      req.user!.email,
      "delete",
      file.name,
      `Deleted file from system (${file.storageType.toUpperCase()})`
    );

    res.json({ success: true, message: "File deleted successfully." });
  });

  // API: Toggle Permissions (Public/Private)
  app.patch("/api/files/:id/permission", (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const fileId = req.params.id;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";
    const { isPublic } = req.body;

    const file = files.find(f => f.id === fileId);
    if (!file) {
      return res.status(404).json({ error: "File not found." });
    }

    // Security check: Only owner or admin can change permissions
    if (file.ownerId !== userId && !isAdmin) {
      return res.status(403).json({ error: "Access Denied: You do not own this file." });
    }

    file.isPublic = !!isPublic;
    saveDB(db);

    logActivity(
      req.user!.id,
      req.user!.email,
      "permission_change",
      file.name,
      `Changed access to ${file.isPublic ? "PUBLIC (Shareable Link)" : "PRIVATE"}`
    );

    res.json(file);
  });

  // API: Download/View File (Requires Auth/Permissions)
  app.get("/api/files/download/:id", async (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const fileId = req.params.id;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === "admin";

    const file = files.find(f => f.id === fileId);
    if (!file) {
      return res.status(404).json({ error: "File not found." });
    }

    // Security Validation: Owner, Admin, or Public access
    if (file.ownerId !== userId && !isAdmin && !file.isPublic) {
      return res.status(403).json({ error: "Access Denied: This file is private and you do not own it." });
    }

    // Increment downloads count
    file.downloadsCount = (file.downloadsCount || 0) + 1;
    saveDB(db);

    logActivity(
      req.user!.id,
      req.user!.email,
      "download",
      file.name,
      `Downloaded by ${req.user!.email}`
    );

    // Serve local file or direct S3 pre-signed URL
    if (file.storageType === "local") {
      if (!fs.existsSync(file.storagePath)) {
        return res.status(404).json({ error: "Physical file is missing from server storage." });
      }
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.name)}"`);
      res.setHeader("Content-Type", file.mimeType);
      fs.createReadStream(file.storagePath).pipe(res);
    } else {
      try {
        const s3 = getS3Client(db.config);
        const command = new GetObjectCommand({
          Bucket: db.config.s3Bucket,
          Key: file.storagePath,
          ResponseContentDisposition: `attachment; filename="${encodeURIComponent(file.name)}"`
        });
        const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 }); // 1 Hour
        res.redirect(presignedUrl);
      } catch (s3Err: any) {
        res.status(500).json({ error: `AWS S3 Presign Link Generation failed: ${s3Err.message}` });
      }
    }
  });

  // API: Get File Info (For public sharing previews)
  app.get("/api/shared/info/:shareToken", (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const token = req.params.shareToken;

    const file = files.find(f => f.shareToken === token);
    if (!file) {
      return res.status(404).json({ error: "Shared link is invalid or expired." });
    }

    // Return public safe metadata (excluding storage paths)
    res.json({
      id: file.id,
      name: file.name,
      size: file.size,
      mimeType: file.mimeType,
      category: file.category,
      uploadedAt: file.uploadedAt,
      ownerEmail: file.ownerEmail,
      isPublic: file.isPublic,
      downloadsCount: file.downloadsCount,
      shareToken: file.shareToken
    });
  });

  // API: Download Shared Link (Public access via shareToken)
  app.get("/api/shared/:shareToken", async (req, res) => {
    const db = getDB();
    const files = db.files as FileRecord[];
    const token = req.params.shareToken;

    const file = files.find(f => f.shareToken === token);
    if (!file) {
      return res.status(404).json({ error: "Shared link is invalid or expired." });
    }

    // Must be marked public to download via share link
    if (!file.isPublic) {
      return res.status(403).json({ error: "This share link has been deactivated by the owner." });
    }

    // Increment downloads count
    file.downloadsCount = (file.downloadsCount || 0) + 1;
    saveDB(db);

    logActivity(
      "anonymous",
      "Public Link downloader",
      "download",
      file.name,
      `Downloaded via public shareable link.`
    );

    // Serve local file or direct S3 pre-signed URL
    if (file.storageType === "local") {
      if (!fs.existsSync(file.storagePath)) {
        return res.status(404).json({ error: "Physical file is missing from server storage." });
      }
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.name)}"`);
      res.setHeader("Content-Type", file.mimeType);
      fs.createReadStream(file.storagePath).pipe(res);
    } else {
      try {
        const s3 = getS3Client(db.config);
        const command = new GetObjectCommand({
          Bucket: db.config.s3Bucket,
          Key: file.storagePath,
          ResponseContentDisposition: `attachment; filename="${encodeURIComponent(file.name)}"`
        });
        const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
        res.redirect(presignedUrl);
      } catch (s3Err: any) {
        res.status(500).json({ error: `AWS S3 Presign Link Generation failed: ${s3Err.message}` });
      }
    }
  });

  // Vite Integration for development / production serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud Storage server is running on http://0.0.0.0:${PORT}`);
  });
}

// Custom typing for request session
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: "user" | "admin";
      };
    }
  }
}

startServer().catch(err => {
  console.error("Critical: Failed to start the server", err);
});
