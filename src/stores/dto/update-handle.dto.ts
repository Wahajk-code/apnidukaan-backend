import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import {
  STORE_HANDLE_MAX_LENGTH,
  STORE_HANDLE_MIN_LENGTH,
  STORE_HANDLE_PATTERN,
} from '../../common/constants/reserved-handles';

export class UpdateHandleDto {
  @IsString()
  @MinLength(STORE_HANDLE_MIN_LENGTH)
  @MaxLength(STORE_HANDLE_MAX_LENGTH)
  @Matches(STORE_HANDLE_PATTERN, {
    message: 'Handle must be lowercase letters, numbers, and hyphens only',
  })
  handle!: string;
}
