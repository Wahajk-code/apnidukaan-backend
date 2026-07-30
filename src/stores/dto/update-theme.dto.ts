import { IsHexColor, IsIn, IsOptional, IsUrl } from 'class-validator';
import { FONT_PAIRINGS } from '../../common/constants/theme-fonts';

const FONT_PAIRING_IDS = FONT_PAIRINGS.map((f) => f.id);

export class UpdateThemeDto {
  @IsHexColor()
  primaryColor!: string;

  @IsHexColor()
  secondaryColor!: string;

  @IsIn(FONT_PAIRING_IDS)
  fontPairingId!: string;

  @IsOptional()
  @IsUrl()
  logoUrl?: string;
}
