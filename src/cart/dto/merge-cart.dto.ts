import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsInt,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class MergeCartItemDto {
  @IsString()
  productId!: string;

  @IsInt()
  @Min(1)
  qty!: number;
}

export class MergeCartDto {
  @IsString()
  storeId!: string;

  @ValidateNested({ each: true })
  @Type(() => MergeCartItemDto)
  @ArrayMinSize(0)
  items!: MergeCartItemDto[];
}
