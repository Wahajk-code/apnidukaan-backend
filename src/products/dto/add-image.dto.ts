import { IsBoolean, IsOptional, IsUrl } from 'class-validator';

export class AddImageDto {
  @IsUrl()
  url!: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
