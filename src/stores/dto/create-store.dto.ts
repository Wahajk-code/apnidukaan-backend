import {
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  STORE_HANDLE_MAX_LENGTH,
  STORE_HANDLE_MIN_LENGTH,
  STORE_HANDLE_PATTERN,
} from '../../common/constants/reserved-handles';

export class CreateStoreDto {
  @IsString()
  @MinLength(STORE_HANDLE_MIN_LENGTH)
  @MaxLength(STORE_HANDLE_MAX_LENGTH)
  @Matches(STORE_HANDLE_PATTERN, {
    message: 'Handle must be lowercase letters, numbers, and hyphens only',
  })
  handle!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shippingFee?: number;
}
