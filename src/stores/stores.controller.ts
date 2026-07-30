import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types/jwt-payload.type';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateHandleDto } from './dto/update-handle.dto';
import { UpdateLayoutDto } from './dto/update-layout.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { UpdateThemeDto } from './dto/update-theme.dto';
import { StoresService } from './stores.service';

@Controller('stores')
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Get('handle-availability')
  checkHandle(@Query('handle') handle: string) {
    return this.storesService.checkHandleAvailability(
      (handle ?? '').toLowerCase().trim(),
    );
  }

  @Get('by-handle/:handle')
  getPublicByHandle(@Param('handle') handle: string) {
    return this.storesService.findPublicByHandle(handle);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  getMine(@CurrentUser() user: JwtAccessPayload) {
    return this.storesService.findMine(user.sub);
  }

  @Get(':id/preview')
  @UseGuards(JwtAuthGuard)
  preview(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.storesService.findByIdForOwner(id, user.sub);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: JwtAccessPayload, @Body() dto: CreateStoreDto) {
    return this.storesService.create(user.sub, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateStoreDto,
  ) {
    return this.storesService.update(id, user.sub, dto);
  }

  @Patch(':id/handle')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  updateHandle(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateHandleDto,
  ) {
    return this.storesService.updateHandle(id, user.sub, dto);
  }

  @Patch(':id/layout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  updateLayout(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateLayoutDto,
  ) {
    return this.storesService.updateLayout(id, user.sub, dto);
  }

  @Patch(':id/theme')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  updateTheme(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateThemeDto,
  ) {
    return this.storesService.updateTheme(id, user.sub, dto);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  publish(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.storesService.publish(id, user.sub);
  }

  @Post(':id/unpublish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  unpublish(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.storesService.unpublish(id, user.sub);
  }
}
