import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsBoolean,
  IsIn,
  IsObject,
  ValidateNested,
} from 'class-validator';
import type { SectionType } from '../store-layout.types';

const SECTION_TYPES: SectionType[] = ['hero', 'productGrid', 'about', 'footer'];

export class StoreSectionDto {
  @IsIn(SECTION_TYPES)
  type!: SectionType;

  @IsBoolean()
  visible!: boolean;

  @IsObject()
  props!: Record<string, unknown>;
}

export class UpdateLayoutDto {
  @ValidateNested({ each: true })
  @Type(() => StoreSectionDto)
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  sections!: StoreSectionDto[];
}
