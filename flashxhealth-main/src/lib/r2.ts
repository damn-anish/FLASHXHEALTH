import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || 'flashxhealth-documents';
const R2_PUBLIC_DOMAIN = process.env.R2_PUBLIC_DOMAIN;

export function isR2Configured(): boolean {
  return Boolean(
    R2_ACCOUNT_ID &&
    R2_ACCESS_KEY_ID &&
    R2_SECRET_ACCESS_KEY &&
    R2_BUCKET_NAME
  );
}

export function getR2Client(): S3Client {
  if (!isR2Configured()) {
    throw new Error('Cloudflare R2 is not fully configured. Missing environment variables.');
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID!,
      secretAccessKey: R2_SECRET_ACCESS_KEY!,
    },
  });
}

export interface GeneratePresignedUrlOptions {
  fileName: string;
  fileType: string;
  fileSize: number;
  profileId?: string;
  folder?: string;
}

export interface PresignedUrlResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  bucket: string;
}

export async function generateR2PresignedUploadUrl({
  fileName,
  fileType,
  fileSize,
  profileId = 'vault',
  folder = 'medical_records',
}: GeneratePresignedUrlOptions): Promise<PresignedUrlResult> {
  const s3 = getR2Client();

  // Sanitize filename to avoid weird character issues
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const key = `${folder}/${profileId}/${timestamp}-${randomSuffix}-${cleanName}`;

  const command = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    ContentType: fileType || 'application/octet-stream',
    ContentLength: fileSize,
  });

  // Presigned URL valid for 60 minutes (enough for large 500MB uploads on slower connections)
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

  // Public URL: use custom domain / r2.dev domain if specified, otherwise cloudflarestorage endpoint
  const publicUrl = R2_PUBLIC_DOMAIN
    ? `${R2_PUBLIC_DOMAIN.replace(/\/$/, '')}/${key}`
    : `https://${R2_BUCKET_NAME}.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;

  return {
    uploadUrl,
    publicUrl,
    key,
    bucket: R2_BUCKET_NAME,
  };
}
