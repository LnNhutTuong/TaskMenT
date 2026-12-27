import { Module } from '@nestjs/common';
import { NhiemVuService } from './nhiem-vu.service.js';
import { NhiemVuController } from './nhiem-vu.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';
import { CongThucModule } from '../cong-thuc/cong-thuc.module.js';

@Module({
  imports: [PrismaModule, PermissionModule, CongThucModule],
  controllers: [NhiemVuController],
  providers: [NhiemVuService],
})
export class NhiemVuModule {}
