import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MergeCartDto } from './dto/merge-cart.dto';

const CART_INCLUDE = {
  items: {
    include: {
      product: { include: { images: { orderBy: { order: 'asc' as const } } } },
    },
  },
} as const;

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateCart(userId: string, storeId: string) {
    let cart = await this.prisma.cart.findUnique({
      where: { userId_storeId: { userId, storeId } },
      include: CART_INCLUDE,
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { userId, storeId },
        include: CART_INCLUDE,
      });
    }

    return this.shapeCart(cart);
  }

  async addItem(
    userId: string,
    storeId: string,
    productId: string,
    qty: number,
  ) {
    const product = await this.getSellableProductOrThrow(productId, storeId);

    const cart = await this.prisma.cart.upsert({
      where: { userId_storeId: { userId, storeId } },
      create: { userId, storeId },
      update: {},
    });

    const existingItem = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    const requestedQty = (existingItem?.qty ?? 0) + qty;
    this.assertStock(product, requestedQty);

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, qty: requestedQty },
      update: { qty: requestedQty },
    });

    return this.getOrCreateCart(userId, storeId);
  }

  async updateItemQty(
    userId: string,
    storeId: string,
    productId: string,
    qty: number,
  ) {
    const cart = await this.requireCart(userId, storeId);
    const product = await this.getSellableProductOrThrow(productId, storeId);
    this.assertStock(product, qty);

    await this.prisma.cartItem.update({
      where: { cartId_productId: { cartId: cart.id, productId } },
      data: { qty },
    });

    return this.getOrCreateCart(userId, storeId);
  }

  async removeItem(userId: string, storeId: string, productId: string) {
    const cart = await this.requireCart(userId, storeId);
    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId },
    });
    return this.getOrCreateCart(userId, storeId);
  }

  /** Merges a guest (localStorage) cart into the user's DB cart on login. */
  async mergeGuestCart(userId: string, dto: MergeCartDto) {
    const cart = await this.prisma.cart.upsert({
      where: { userId_storeId: { userId, storeId: dto.storeId } },
      create: { userId, storeId: dto.storeId },
      update: {},
    });

    for (const item of dto.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product || product.storeId !== dto.storeId || product.softDeletedAt)
        continue;

      const existing = await this.prisma.cartItem.findUnique({
        where: {
          cartId_productId: { cartId: cart.id, productId: item.productId },
        },
      });
      const mergedQty = Math.min(
        (existing?.qty ?? 0) + item.qty,
        product.stock,
      );
      if (mergedQty <= 0) continue;

      await this.prisma.cartItem.upsert({
        where: {
          cartId_productId: { cartId: cart.id, productId: item.productId },
        },
        create: { cartId: cart.id, productId: item.productId, qty: mergedQty },
        update: { qty: mergedQty },
      });
    }

    return this.getOrCreateCart(userId, dto.storeId);
  }

  private async requireCart(userId: string, storeId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId_storeId: { userId, storeId } },
    });
    if (!cart) throw new NotFoundException('Cart not found');
    return cart;
  }

  private async getSellableProductOrThrow(productId: string, storeId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (
      !product ||
      product.storeId !== storeId ||
      product.softDeletedAt ||
      product.status !== 'published'
    ) {
      throw new NotFoundException('Product not available');
    }
    return product;
  }

  private assertStock(
    product: { stock: number; name: string },
    requestedQty: number,
  ) {
    if (requestedQty > product.stock) {
      throw new BadRequestException(
        `Only ${product.stock} of "${product.name}" left in stock`,
      );
    }
  }

  private shapeCart(cart: {
    items: { productId: string; qty: number; product: { price: unknown } }[];
  }) {
    const subtotal = cart.items.reduce(
      (sum, item) => sum + Number(item.product.price) * item.qty,
      0,
    );
    const totalItems = cart.items.reduce((sum, item) => sum + item.qty, 0);
    return { ...cart, subtotal, totalItems };
  }
}
