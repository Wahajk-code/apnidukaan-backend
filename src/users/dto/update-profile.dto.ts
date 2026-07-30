import { IsOptional, IsPhoneNumber } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsPhoneNumber()
  phone?: string;
}
