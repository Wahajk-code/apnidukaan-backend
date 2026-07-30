import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminService } from './admin.service';
import { UpdateStoreStatusDto } from './dto/update-store-status.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stores')
  findAllStores() {
    return this.adminService.findAllStores();
  }

  @Patch('stores/:id/status')
  updateStoreStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStoreStatusDto,
  ) {
    return this.adminService.updateStoreStatus(id, dto);
  }

  @Get('orders')
  findAllOrders() {
    return this.adminService.findAllOrders();
  }
}
