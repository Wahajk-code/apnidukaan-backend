import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import {
  RESERVED_STORE_HANDLES,
  STORE_HANDLE_CHANGE_COOLDOWN_DAYS,
  isValidHandleFormat,
} from '../common/constants/reserved-handles';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateHandleDto } from './dto/update-handle.dto';
import { UpdateLayoutDto } from './dto/update-layout.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { UpdateThemeDto } from './dto/update-theme.dto';
import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_THEME_CONFIG,
} from './store-layout.types';

export type HandleAvailability =
  | { available: true }
  | { available: false; reason: 'reserved' | 'taken' | 'invalid' };

@Injectable()
export class StoresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async checkHandleAvailability(handle: string): Promise<HandleAvailability> {
    if (!isValidHandleFormat(handle)) {
      return { available: false, reason: 'invalid' };
    }
    if (RESERVED_STORE_HANDLES.has(handle)) {
      return { available: false, reason: 'reserved' };
    }
    const existing = await this.prisma.store.findUnique({ where: { handle } });
    if (existing) {
      return { available: false, reason: 'taken' };
    }
    return { available: true };
  }

  async create(ownerUserId: string, dto: CreateStoreDto) {
    const availability = await this.checkHandleAvailability(dto.handle);
    if (!availability.available) {
      throw new ConflictException(
        `Store handle is unavailable: ${availability.reason}`,
      );
    }

    const existingOwnedStore = await this.prisma.store.findFirst({
      where: { ownerUserId },
    });
    if (existingOwnedStore) {
      throw new ConflictException('You already have a store');
    }

    const store = await this.prisma.store.create({
      data: {
        ownerUserId,
        handle: dto.handle,
        name: dto.name,
        description: dto.description,
        shippingFee: dto.shippingFee ?? 0,
        status: 'active', // auto-approved for now; admin approve/reject flips this later
        layoutConfig: DEFAULT_LAYOUT_CONFIG as unknown as Prisma.InputJsonValue,
        themeConfig: DEFAULT_THEME_CONFIG as unknown as Prisma.InputJsonValue,
      },
    });

    await this.usersService.addRole(ownerUserId, Role.seller);

    return store;
  }

  async findMine(ownerUserId: string) {
    const store = await this.prisma.store.findFirst({ where: { ownerUserId } });
    if (!store) throw new NotFoundException('You do not have a store yet');
    return store;
  }

  /** Public lookup — only returns stores that are published and not suspended/paused. */
  async findPublicByHandle(handle: string) {
    const store = await this.prisma.store.findUnique({ where: { handle } });
    if (!store || store.status !== 'active' || !store.publishedAt) {
      throw new NotFoundException('Store not found');
    }
    return store;
  }

  async findByIdForOwner(id: string, ownerUserId: string) {
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) throw new NotFoundException('Store not found');
    if (store.ownerUserId !== ownerUserId) throw new ForbiddenException();
    return store;
  }

  async update(id: string, ownerUserId: string, dto: UpdateStoreDto) {
    await this.findByIdForOwner(id, ownerUserId);
    return this.prisma.store.update({ where: { id }, data: dto });
  }

  async updateHandle(id: string, ownerUserId: string, dto: UpdateHandleDto) {
    const store = await this.findByIdForOwner(id, ownerUserId);

    const cooldownEndsAt = new Date(store.handleUpdatedAt);
    cooldownEndsAt.setDate(
      cooldownEndsAt.getDate() + STORE_HANDLE_CHANGE_COOLDOWN_DAYS,
    );
    if (cooldownEndsAt > new Date()) {
      throw new BadRequestException(
        `Store handle can only be changed once every ${STORE_HANDLE_CHANGE_COOLDOWN_DAYS} days. Try again after ${cooldownEndsAt.toISOString()}`,
      );
    }

    const availability = await this.checkHandleAvailability(dto.handle);
    if (!availability.available) {
      throw new ConflictException(
        `Store handle is unavailable: ${availability.reason}`,
      );
    }

    return this.prisma.store.update({
      where: { id },
      data: { handle: dto.handle, handleUpdatedAt: new Date() },
    });
  }

  async updateLayout(id: string, ownerUserId: string, dto: UpdateLayoutDto) {
    await this.findByIdForOwner(id, ownerUserId);
    return this.prisma.store.update({
      where: { id },
      data: { layoutConfig: dto as unknown as Prisma.InputJsonValue },
    });
  }

  async updateTheme(id: string, ownerUserId: string, dto: UpdateThemeDto) {
    await this.findByIdForOwner(id, ownerUserId);
    return this.prisma.store.update({
      where: { id },
      data: { themeConfig: dto as unknown as Prisma.InputJsonValue },
    });
  }

  async publish(id: string, ownerUserId: string) {
    await this.findByIdForOwner(id, ownerUserId);
    return this.prisma.store.update({
      where: { id },
      data: { publishedAt: new Date() },
    });
  }

  async unpublish(id: string, ownerUserId: string) {
    await this.findByIdForOwner(id, ownerUserId);
    return this.prisma.store.update({
      where: { id },
      data: { publishedAt: null },
    });
  }
}
