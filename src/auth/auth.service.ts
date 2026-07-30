import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import ms from 'ms';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAccessPayload, JwtRefreshPayload } from './types/jwt-payload.type';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function toMs(ttl: string): number {
  return ms(ttl as Parameters<typeof ms>[0]);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        roles: [dto.role as Role],
      },
    });

    return this.issueTokens(user.id, user.email, user.roles);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokens(user.id, user.email, user.roles);
  }

  async logout(userId: string, refreshToken: string) {
    const payload = this.decodeRefreshTokenUnsafe(refreshToken);
    if (payload?.tokenId) {
      await this.prisma.refreshToken.updateMany({
        where: { id: payload.tokenId, userId },
        data: { revokedAt: new Date() },
      });
    }
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: JwtRefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtRefreshPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
    });
    if (
      !stored ||
      stored.userId !== payload.sub ||
      stored.revokedAt ||
      stored.expiresAt < new Date() ||
      stored.tokenHash !== hashToken(refreshToken)
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: payload.sub },
    });
    return this.issueTokens(user.id, user.email, user.roles);
  }

  async requestPasswordReset(
    email: string,
  ): Promise<{ token: string; userId: string } | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;

    const rawToken = randomBytes(32).toString('hex');
    const ttl = this.config.get<string>('PASSWORD_RESET_TOKEN_TTL') ?? '1h';

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + toMs(ttl)),
      },
    });

    return { token: rawToken, userId: user.id };
  }

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = hashToken(rawToken);
    const record = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });

    if (!record) {
      throw new UnauthorizedException(
        'Invalid or expired password reset token',
      );
    }

    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  private async issueTokens(
    userId: string,
    email: string,
    roles: Role[],
  ): Promise<AuthTokens> {
    const accessPayload: JwtAccessPayload = { sub: userId, email, roles };
    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL') ?? '15m',
    } as JwtSignOptions);

    const refreshTtl = this.config.get<string>('JWT_REFRESH_TTL') ?? '30d';
    const refreshTokenExpiresAt = new Date(Date.now() + toMs(refreshTtl));

    const tokenRecord = await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: '',
        expiresAt: refreshTokenExpiresAt,
      },
    });

    const refreshPayload: JwtRefreshPayload = {
      sub: userId,
      tokenId: tokenRecord.id,
    };
    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshTtl,
    } as JwtSignOptions);

    await this.prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { tokenHash: hashToken(refreshToken) },
    });

    return { accessToken, refreshToken, refreshTokenExpiresAt };
  }

  private decodeRefreshTokenUnsafe(
    refreshToken: string,
  ): JwtRefreshPayload | null {
    try {
      return this.jwt.decode(refreshToken);
    } catch {
      return null;
    }
  }
}
