import { IsIn, IsString, Matches } from 'class-validator';

export const UPLOAD_FOLDERS = [
  'products',
  'store-logos',
  'payment-proofs',
] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export class CreateSignedUploadDto {
  @IsIn(UPLOAD_FOLDERS)
  folder!: UploadFolder;

  @IsString()
  @Matches(/^image\/(png|jpe?g|webp|gif)$/, {
    message: 'contentType must be an image mime type (png, jpeg, webp, gif)',
  })
  contentType!: string;
}
