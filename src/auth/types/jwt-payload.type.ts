import { Role } from '@prisma/client';

export interface JwtAccessPayload {
  sub: string;
  email: string;
  roles: Role[];
}

export interface JwtRefreshPayload {
  sub: string;
  tokenId: string;
}
