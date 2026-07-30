import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateStoreStatusDto } from './dto/update-store-status.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  findAllStores() {
    return this.prisma.store.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateStoreStatus(storeId: string, dto: UpdateStoreStatusDto) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store) throw new NotFoundException('Store not found');
    return this.prisma.store.update({
      where: { id: storeId },
      data: { status: dto.status },
    });
  }

  findAllOrders() {
    return this.prisma.order.findMany({
      include: { items: true, store: { select: { name: true, handle: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
