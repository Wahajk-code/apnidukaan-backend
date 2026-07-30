import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { PaymentsService } from '../payments/payments.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { buildStatusTimeline, canTransition } from './order-status.constants';

const ORDER_INCLUDE = { items: { include: { product: true } } } as const;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storesService: StoresService,
    private readonly paymentsService: PaymentsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async checkout(buyerUserId: string | null, dto: CheckoutDto) {
    const store = await this.prisma.store.findUnique({
      where: { id: dto.storeId },
    });
    if (!store || store.status !== 'active') {
      throw new NotFoundException('Store not found');
    }

    const provider = this.paymentsService.getProvider(dto.paymentMethod);
    provider.validateCheckoutInput({ paymentProofUrl: dto.paymentProofUrl });

    const products = await this.prisma.product.findMany({
      where: { id: { in: dto.items.map((i) => i.productId) } },
    });

    let subtotal = 0;
    const orderItemsData: {
      productId: string;
      qty: number;
      unitPrice: number;
    }[] = [];

    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId);
      if (
        !product ||
        product.storeId !== dto.storeId ||
        product.status !== 'published' ||
        product.softDeletedAt
      ) {
        throw new BadRequestException(
          `Product ${item.productId} is not available`,
        );
      }
      if (product.stock < item.qty) {
        throw new BadRequestException(
          `Only ${product.stock} of "${product.name}" left in stock`,
        );
      }
      subtotal += Number(product.price) * item.qty;
      orderItemsData.push({
        productId: product.id,
        qty: item.qty,
        unitPrice: Number(product.price),
      });
    }

    const shippingFee = Number(store.shippingFee);
    const total = subtotal + shippingFee;

    const order = await this.prisma.$transaction(async (tx) => {
      for (const item of orderItemsData) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.qty } },
          data: { stock: { decrement: item.qty } },
        });
        if (result.count === 0) {
          throw new BadRequestException(
            'Stock changed while placing your order, please retry',
          );
        }
      }

      const created = await tx.order.create({
        data: {
          buyerUserId: buyerUserId ?? undefined,
          storeId: dto.storeId,
          status: OrderStatus.pending,
          subtotal,
          shippingFee,
          total,
          addressSnapshot: dto.address as unknown as Prisma.InputJsonValue,
          paymentMethod: dto.paymentMethod,
          paymentProofUrl: dto.paymentProofUrl,
          items: { create: orderItemsData },
        },
        include: ORDER_INCLUDE,
      });

      if (buyerUserId) {
        const cart = await tx.cart.findUnique({
          where: {
            userId_storeId: { userId: buyerUserId, storeId: dto.storeId },
          },
        });
        if (cart) {
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        }
      }

      return created;
    });

    const buyer = buyerUserId
      ? await this.prisma.user.findUnique({ where: { id: buyerUserId } })
      : null;
    await this.notificationsService.notifyOrderCreated({
      orderId: order.id,
      storeId: store.id,
      storeName: store.name,
      total,
      buyerUserId: buyerUserId ?? null,
      buyerEmail: buyer?.email ?? null,
      sellerUserId: store.ownerUserId,
      sellerEmail: (
        await this.prisma.user.findUniqueOrThrow({
          where: { id: store.ownerUserId },
        })
      ).email,
    });

    return { ...order, timeline: buildStatusTimeline(order.status) };
  }

  async findMineForBuyer(buyerUserId: string) {
    const orders = await this.prisma.order.findMany({
      where: { buyerUserId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => ({
      ...order,
      timeline: buildStatusTimeline(order.status),
    }));
  }

  async findOneForBuyer(id: string, buyerUserId: string) {
    const order = await this.getOrderOrThrow(id);
    if (order.buyerUserId !== buyerUserId) throw new ForbiddenException();
    return { ...order, timeline: buildStatusTimeline(order.status) };
  }

  async findForStoreOwner(storeId: string, ownerUserId: string) {
    await this.storesService.findByIdForOwner(storeId, ownerUserId);
    const orders = await this.prisma.order.findMany({
      where: { storeId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => ({
      ...order,
      timeline: buildStatusTimeline(order.status),
    }));
  }

  async cancel(id: string, buyerUserId: string) {
    const order = await this.getOrderOrThrow(id);
    if (order.buyerUserId !== buyerUserId) throw new ForbiddenException();
    if (order.status !== OrderStatus.pending) {
      throw new BadRequestException('Only pending orders can be cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.qty } },
        });
      }
      return tx.order.update({
        where: { id },
        data: { status: OrderStatus.cancelled },
      });
    });
  }

  async updateStatus(
    id: string,
    ownerUserId: string,
    dto: UpdateOrderStatusDto,
  ) {
    const order = await this.getOrderOrThrow(id);
    await this.storesService.findByIdForOwner(order.storeId, ownerUserId);

    if (!canTransition(order.status, dto.status)) {
      throw new BadRequestException(
        `Cannot move order from ${order.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
    });
    return { ...updated, timeline: buildStatusTimeline(updated.status) };
  }

  async markPaymentReceived(id: string, ownerUserId: string) {
    const order = await this.getOrderOrThrow(id);
    await this.storesService.findByIdForOwner(order.storeId, ownerUserId);

    if (order.paymentMethod !== 'bank_transfer') {
      throw new BadRequestException(
        'Only bank transfer orders require manual confirmation',
      );
    }

    return this.prisma.order.update({
      where: { id },
      data: { paymentReceivedAt: new Date() },
    });
  }

  async submitPaymentProof(
    id: string,
    buyerUserId: string,
    paymentProofUrl: string,
  ) {
    const order = await this.getOrderOrThrow(id);
    if (order.buyerUserId !== buyerUserId) throw new ForbiddenException();
    if (order.paymentMethod !== 'bank_transfer') {
      throw new BadRequestException(
        'Payment proof only applies to bank transfer orders',
      );
    }

    return this.prisma.order.update({
      where: { id },
      data: { paymentProofUrl },
    });
  }

  private async getOrderOrThrow(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }
}
