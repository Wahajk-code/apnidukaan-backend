import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { slugify } from '../common/utils/slugify';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storesService: StoresService,
  ) {}

  findForStore(storeId: string) {
    return this.prisma.category.findMany({
      where: { storeId },
      orderBy: { name: 'asc' },
    });
  }

  async create(storeId: string, ownerUserId: string, dto: CreateCategoryDto) {
    await this.storesService.findByIdForOwner(storeId, ownerUserId);
    const slug = slugify(dto.name);

    const existing = await this.prisma.category.findUnique({
      where: { storeId_slug: { storeId, slug } },
    });
    if (existing) {
      throw new ConflictException(
        'A category with this name already exists in your store',
      );
    }

    return this.prisma.category.create({
      data: { storeId, name: dto.name, slug },
    });
  }

  async update(id: string, ownerUserId: string, dto: UpdateCategoryDto) {
    const category = await this.findOwnedCategory(id, ownerUserId);
    const slug = slugify(dto.name);
    return this.prisma.category.update({
      where: { id: category.id },
      data: { name: dto.name, slug },
    });
  }

  async remove(id: string, ownerUserId: string) {
    const category = await this.findOwnedCategory(id, ownerUserId);
    await this.prisma.category.delete({ where: { id: category.id } });
    return { success: true };
  }

  private async findOwnedCategory(id: string, ownerUserId: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');
    await this.storesService.findByIdForOwner(category.storeId, ownerUserId);
    return category;
  }
}
