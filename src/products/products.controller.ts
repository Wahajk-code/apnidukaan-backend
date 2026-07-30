import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types/jwt-payload.type';
import { AddImageDto } from './dto/add-image.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { ReorderImagesDto } from './dto/reorder-images.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('stores/:storeId/products')
  findPublicForStore(@Param('storeId') storeId: string) {
    return this.productsService.findPublicForStore(storeId);
  }

  @Get('stores/:storeId/products/:slug/by-slug')
  findPublicBySlug(
    @Param('storeId') storeId: string,
    @Param('slug') slug: string,
  ) {
    return this.productsService.findPublicBySlug(storeId, slug);
  }

  @Get('stores/:storeId/products/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  findAllForOwner(
    @Param('storeId') storeId: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.productsService.findAllForOwner(storeId, user.sub);
  }

  @Get('products/:id/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  findOneForOwner(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.productsService.findOneForOwner(id, user.sub);
  }

  @Post('stores/:storeId/products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  create(
    @Param('storeId') storeId: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: CreateProductDto,
  ) {
    return this.productsService.create(storeId, user.sub, dto);
  }

  @Patch('products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, user.sub, dto);
  }

  @Delete('products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  softDelete(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.productsService.softDelete(id, user.sub);
  }

  @Post('products/:id/restore')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  restore(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.productsService.restore(id, user.sub);
  }

  @Post('products/:id/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  addImage(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: AddImageDto,
  ) {
    return this.productsService.addImage(id, user.sub, dto);
  }

  @Patch('products/:id/images/order')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  reorderImages(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: ReorderImagesDto,
  ) {
    return this.productsService.reorderImages(id, user.sub, dto);
  }

  @Delete('products/:id/images/:imageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  removeImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.productsService.removeImage(id, imageId, user.sub);
  }
}
