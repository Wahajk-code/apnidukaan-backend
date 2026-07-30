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
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('stores/:storeId/categories')
  findForStore(@Param('storeId') storeId: string) {
    return this.categoriesService.findForStore(storeId);
  }

  @Post('stores/:storeId/categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  create(
    @Param('storeId') storeId: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.categoriesService.create(storeId, user.sub, dto);
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, user.sub, dto);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  remove(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.categoriesService.remove(id, user.sub);
  }
}
