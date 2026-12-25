import { NextRequest, NextResponse } from 'next/server';
import { isR2Configured, generateR2PresignedUploadUrl } from '@/lib/r2';

const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500MB

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fileName, fileType, fileSize, profileId, folder } = body;

    if (!fileName) {
      return NextResponse.json(
        { error: 'Missing fileName in request body' },
        { status: 400 }
      );
    }

    if (typeof fileSize === 'number' && fileSize > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { 
          error: 'File size exceeds 500MB limit', 
          maxSizeBytes: MAX_FILE_SIZE_BYTES,
          fileSizeBytes: fileSize 
        },
        { status: 400 }
      );
    }

    if (!isR2Configured()) {
      return NextResponse.json({
        success: false,
        isR2Configured: false,
        message: 'Cloudflare R2 storage credentials are not yet configured in environment variables. Base64 fallback active for smaller files.',
      });
    }

    const presignedData = await generateR2PresignedUploadUrl({
      fileName,
      fileType: fileType || 'application/octet-stream',
      fileSize: Number(fileSize) || 0,
      profileId: profileId || 'vault',
      folder: folder || 'medical_records',
    });

    return NextResponse.json({
      success: true,
      isR2Configured: true,
      uploadUrl: presignedData.uploadUrl,
      publicUrl: presignedData.publicUrl,
      key: presignedData.key,
      method: 'R2_DIRECT',
    });
  } catch (error: any) {
    console.error('Error generating R2 upload URL:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate upload URL' },
      { status: 500 }
    );
  }
}
