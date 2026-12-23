import { Module } from '@nestjs/common';
import { CongThucService } from './cong-thuc.service.js';
import { CongThucController } from './cong-thuc.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';
import { BoTinhCongThucService } from './bo-tinh-cong-thuc.service.js';

@Module({
  imports: [PrismaModule, PermissionModule],
  controllers: [CongThucController],
  providers: [CongThucService, BoTinhCongThucService],
  exports: [BoTinhCongThucService]
})
export class CongThucModule {}
