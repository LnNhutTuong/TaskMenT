import { Module } from '@nestjs/common';
import { QuyTrinhService } from './quy-trinh.service.js';
import { QuyTrinhController } from './quy-trinh.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';


@Module({
  imports: [PrismaModule, PermissionModule],
  controllers: [QuyTrinhController],
  providers: [QuyTrinhService],
})
export class QuyTrinhModule {}
