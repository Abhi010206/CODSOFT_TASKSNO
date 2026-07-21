export type FileCategory = 'document' | 'image' | 'video' | 'audio' | 'archive' | 'other';

export interface FileRecord {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  category: FileCategory;
  uploadedAt: string;
  ownerId: string;
  ownerEmail: string;
  isPublic: boolean;
  shareToken: string;
  storageType: 'local' | 's3';
  storagePath: string; // disk path or S3 key
  downloadsCount: number;
}

export interface StorageConfig {
  provider: 'local' | 's3';
  s3Bucket: string;
  s3Region: string;
  s3AccessKeyId: string;
  s3SecretAccessKey: string;
}

export interface StorageStats {
  totalSize: number;
  totalFiles: number;
  categoryCounts: Record<FileCategory, number>;
  categorySizes: Record<FileCategory, number>;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  action: 'upload' | 'download' | 'delete' | 'share' | 'permission_change' | 'view';
  fileName: string;
  details: string;
}

export interface UserProfile {
  id: string;
  email: string;
  role: 'user' | 'admin';
}
