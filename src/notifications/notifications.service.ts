import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { EMAIL_QUEUE } from './email.types';

export interface OrderCreatedEvent {
  orderId: string;
  storeId: string;
  storeName: string;
  total: number;
  buyerUserId: string | null;
  buyerEmail: string | null;
  sellerUserId: string;
  sellerEmail: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue(EMAIL_QUEUE) private readonly emailQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  async notifyOrderCreated(event: OrderCreatedEvent) {
    await this.prisma.notification.create({
      data: {
        userId: event.sellerUserId,
        type: 'new_order',
        payload: {
          orderId: event.orderId,
          storeId: event.storeId,
          total: event.total,
        },
      },
    });
    await this.emailQueue.add('new-order-alert', {
      to: event.sellerEmail,
      orderId: event.orderId,
      storeName: event.storeName,
      total: event.total,
    });

    if (event.buyerUserId && event.buyerEmail) {
      await this.prisma.notification.create({
        data: {
          userId: event.buyerUserId,
          type: 'order_confirmation',
          payload: {
            orderId: event.orderId,
            storeId: event.storeId,
            total: event.total,
          },
        },
      });
      await this.emailQueue.add('order-confirmation', {
        to: event.buyerEmail,
        orderId: event.orderId,
        storeName: event.storeName,
        total: event.total,
      });
    }
  }

  findMine(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markRead(id: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
    return { success: true };
  }
}
