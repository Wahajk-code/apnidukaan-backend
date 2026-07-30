import { IsIn } from 'class-validator';

export class UpdateStoreStatusDto {
  @IsIn(['active', 'paused', 'suspended', 'pending'])
  status!: 'active' | 'paused' | 'suspended' | 'pending';
}
