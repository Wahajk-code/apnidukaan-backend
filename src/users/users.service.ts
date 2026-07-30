import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const SAFE_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  roles: true,
  emailVerified: true,
  createdAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_SELECT,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: SAFE_SELECT,
    });
  }

  /** Idempotently grants a role to a user, e.g. when they create their first store. */
  async addRole(id: string, role: Role) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id } });
    if (user.roles.includes(role)) return user;

    return this.prisma.user.update({
      where: { id },
      data: { roles: { set: [...user.roles, role] } },
      select: SAFE_SELECT,
    });
  }
}
