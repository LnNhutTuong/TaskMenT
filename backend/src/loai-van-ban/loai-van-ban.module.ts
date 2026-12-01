import { Module } from '@nestjs/common';
import { LoaiVanBanService } from './loai-van-ban.service.js';
import { LoaiVanBanController } from './loai-van-ban.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';

@Module({
  controllers: [LoaiVanBanController],
  providers: [LoaiVanBanService],
  imports: [PrismaModule, PermissionModule],
  exports: [LoaiVanBanService]
})
export class LoaiVanBanModule {}
