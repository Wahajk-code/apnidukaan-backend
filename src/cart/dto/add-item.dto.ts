import { IsInt, IsString, Min } from 'class-validator';

export class AddItemDto {
  @IsString()
  storeId!: string;

  @IsString()
  productId!: string;

  @IsInt()
  @Min(1)
  qty!: number;
}
