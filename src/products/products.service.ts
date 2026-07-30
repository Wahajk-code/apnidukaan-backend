import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { slugify } from '../common/utils/slugify';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AddImageDto } from './dto/add-image.dto';
import { ReorderImagesDto } from './dto/reorder-images.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storesService: StoresService,
  ) {}

  async findPublicForStore(storeId: string) {
    return this.prisma.product.findMany({
      where: { storeId, status: 'published', softDeletedAt: null },
      include: { images: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPublicBySlug(storeId: string, slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { storeId_slug: { storeId, slug } },
      include: { images: { orderBy: { order: 'asc' } }, category: true },
    });
    if (!product || product.status !== 'published' || product.softDeletedAt) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async findAllForOwner(storeId: string, ownerUserId: string) {
    await this.storesService.findByIdForOwner(storeId, ownerUserId);
    return this.prisma.product.findMany({
      where: { storeId },
      include: { images: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForOwner(id: string, ownerUserId: string) {
    const product = await this.findWithOwnerCheck(id, ownerUserId);
    return product;
  }

  async create(storeId: string, ownerUserId: string, dto: CreateProductDto) {
    await this.storesService.findByIdForOwner(storeId, ownerUserId);

    if (dto.categoryId) {
      await this.assertCategoryBelongsToStore(dto.categoryId, storeId);
    }

    const slug = await this.uniqueSlugForStore(storeId, dto.name);

    return this.prisma.product.create({
      data: {
        storeId,
        categoryId: dto.categoryId,
        name: dto.name,
        slug,
        description: dto.description,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
        sku: dto.sku,
        stock: dto.stock,
        status: dto.status ?? 'draft',
      },
      include: { images: true },
    });
  }

  async update(id: string, ownerUserId: string, dto: UpdateProductDto) {
    const product = await this.findWithOwnerCheck(id, ownerUserId);

    if (dto.categoryId) {
      await this.assertCategoryBelongsToStore(dto.categoryId, product.storeId);
    }

    const slug = dto.name
      ? await this.uniqueSlugForStore(product.storeId, dto.name, product.id)
      : undefined;

    return this.prisma.product.update({
      where: { id },
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
        sku: dto.sku,
        categoryId: dto.categoryId,
        stock: dto.stock,
        status: dto.status,
      },
      include: { images: { orderBy: { order: 'asc' } } },
    });
  }

  async softDelete(id: string, ownerUserId: string) {
    await this.findWithOwnerCheck(id, ownerUserId);
    return this.prisma.product.update({
      where: { id },
      data: { softDeletedAt: new Date() },
    });
  }

  async restore(id: string, ownerUserId: string) {
    await this.findWithOwnerCheck(id, ownerUserId);
    return this.prisma.product.update({
      where: { id },
      data: { softDeletedAt: null },
    });
  }

  async addImage(productId: string, ownerUserId: string, dto: AddImageDto) {
    const product = await this.findWithOwnerCheck(productId, ownerUserId);
    const count = await this.prisma.productImage.count({
      where: { productId },
    });

    const makePrimary = dto.isPrimary || count === 0;
    if (makePrimary) {
      await this.prisma.productImage.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }

    return this.prisma.productImage.create({
      data: {
        productId: product.id,
        url: dto.url,
        order: count,
        isPrimary: makePrimary,
      },
    });
  }

  async reorderImages(
    productId: string,
    ownerUserId: string,
    dto: ReorderImagesDto,
  ) {
    await this.findWithOwnerCheck(productId, ownerUserId);

    await this.prisma.$transaction([
      ...dto.imageIdsInOrder.map((imageId, index) =>
        this.prisma.productImage.update({
          where: { id: imageId },
          data: { order: index, isPrimary: imageId === dto.primaryImageId },
        }),
      ),
    ]);

    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: { order: 'asc' },
    });
  }

  async removeImage(productId: string, imageId: string, ownerUserId: string) {
    await this.findWithOwnerCheck(productId, ownerUserId);
    await this.prisma.productImage.delete({ where: { id: imageId } });
    return { success: true };
  }

  private async findWithOwnerCheck(id: string, ownerUserId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    await this.storesService.findByIdForOwner(product.storeId, ownerUserId);
    return product;
  }

  private async assertCategoryBelongsToStore(
    categoryId: string,
    storeId: string,
  ) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category || category.storeId !== storeId) {
      throw new BadRequestException('Category does not belong to this store');
    }
  }

  private async uniqueSlugForStore(
    storeId: string,
    name: string,
    excludeProductId?: string,
  ): Promise<string> {
    const base = slugify(name);
    let candidate = base;
    let suffix = 1;

    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { storeId_slug: { storeId, slug: candidate } },
      });
      if (!existing || existing.id === excludeProductId) return candidate;
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }
  }
}
