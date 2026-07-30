import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateSignedUploadDto } from './dto/create-signed-upload.dto';
import { UploadsService } from './uploads.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('signed-url')
  createSignedUpload(@Body() dto: CreateSignedUploadDto) {
    return this.uploadsService.createSignedUpload(dto.folder, dto.contentType);
  }
}
