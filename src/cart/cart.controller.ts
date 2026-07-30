import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types/jwt-payload.type';
import { AddItemDto } from './dto/add-item.dto';
import { MergeCartDto } from './dto/merge-cart.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { CartService } from './cart.service';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(
    @CurrentUser() user: JwtAccessPayload,
    @Query('storeId') storeId: string,
  ) {
    return this.cartService.getOrCreateCart(user.sub, storeId);
  }

  @Post('items')
  addItem(@CurrentUser() user: JwtAccessPayload, @Body() dto: AddItemDto) {
    return this.cartService.addItem(
      user.sub,
      dto.storeId,
      dto.productId,
      dto.qty,
    );
  }

  @Patch('items/:productId')
  updateItem(
    @CurrentUser() user: JwtAccessPayload,
    @Param('productId') productId: string,
    @Query('storeId') storeId: string,
    @Body() dto: UpdateItemDto,
  ) {
    return this.cartService.updateItemQty(
      user.sub,
      storeId,
      productId,
      dto.qty,
    );
  }

  @Delete('items/:productId')
  removeItem(
    @CurrentUser() user: JwtAccessPayload,
    @Param('productId') productId: string,
    @Query('storeId') storeId: string,
  ) {
    return this.cartService.removeItem(user.sub, storeId, productId);
  }

  @Post('merge')
  mergeGuestCart(
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: MergeCartDto,
  ) {
    return this.cartService.mergeGuestCart(user.sub, dto);
  }
}
