import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { UploadFolder } from './dto/create-signed-upload.dto';

const SIGNED_URL_TTL_SECONDS = 300;

@Injectable()
export class UploadsService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicUrlBase: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = this.config.get<string>('R2_BUCKET') ?? 'apnidukaan';
    this.publicUrlBase = (
      this.config.get<string>('R2_PUBLIC_URL') ?? ''
    ).replace(/\/$/, '');

    this.s3 = new S3Client({
      region: 'auto',
      endpoint: this.config.get<string>('R2_ENDPOINT'),
      credentials: {
        accessKeyId: this.config.get<string>('R2_ACCESS_KEY_ID') ?? '',
        secretAccessKey: this.config.get<string>('R2_SECRET_ACCESS_KEY') ?? '',
      },
    });
  }

  async createSignedUpload(folder: UploadFolder, contentType: string) {
    const extension =
      contentType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'bin';
    const key = `${folder}/${randomUUID()}.${extension}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, {
      expiresIn: SIGNED_URL_TTL_SECONDS,
    });

    return {
      uploadUrl,
      key,
      publicUrl: `${this.publicUrlBase}/${key}`,
    };
  }
}
