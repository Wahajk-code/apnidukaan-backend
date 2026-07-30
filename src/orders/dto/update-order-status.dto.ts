import { IsIn } from 'class-validator';

export const SELLER_SETTABLE_STATUSES = [
  'processing',
  'shipped',
  'delivered',
] as const;

export class UpdateOrderStatusDto {
  @IsIn(SELLER_SETTABLE_STATUSES)
  status!: (typeof SELLER_SETTABLE_STATUSES)[number];
}
