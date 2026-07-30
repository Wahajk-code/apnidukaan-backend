import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types/jwt-payload.type';
import { CheckoutDto } from './dto/checkout.dto';
import { SubmitPaymentProofDto } from './dto/submit-payment-proof.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('orders/checkout')
  @UseGuards(OptionalJwtAuthGuard)
  checkout(
    @CurrentUser() user: JwtAccessPayload | null,
    @Body() dto: CheckoutDto,
  ) {
    return this.ordersService.checkout(user?.sub ?? null, dto);
  }

  @Get('orders/mine')
  @UseGuards(JwtAuthGuard)
  findMine(@CurrentUser() user: JwtAccessPayload) {
    return this.ordersService.findMineForBuyer(user.sub);
  }

  @Get('orders/:id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.ordersService.findOneForBuyer(id, user.sub);
  }

  @Post('orders/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@Param('id') id: string, @CurrentUser() user: JwtAccessPayload) {
    return this.ordersService.cancel(id, user.sub);
  }

  @Post('orders/:id/payment-proof')
  @UseGuards(JwtAuthGuard)
  submitPaymentProof(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: SubmitPaymentProofDto,
  ) {
    return this.ordersService.submitPaymentProof(
      id,
      user.sub,
      dto.paymentProofUrl,
    );
  }

  @Get('stores/:storeId/orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  findForStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.ordersService.findForStoreOwner(storeId, user.sub);
  }

  @Patch('orders/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, user.sub, dto);
  }

  @Post('orders/:id/mark-payment-received')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.seller)
  markPaymentReceived(
    @Param('id') id: string,
    @CurrentUser() user: JwtAccessPayload,
  ) {
    return this.ordersService.markPaymentReceived(id, user.sub);
  }
}
