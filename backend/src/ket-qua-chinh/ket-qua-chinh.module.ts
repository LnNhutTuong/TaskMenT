import { Module } from '@nestjs/common';
import { KetQuaChinhService } from './ket-qua-chinh.service.js';
import { KetQuaChinhController } from './ket-qua-chinh.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';

@Module({
  imports: [PrismaModule, PermissionModule],
  controllers: [KetQuaChinhController],
  providers: [KetQuaChinhService],
})
export class KetQuaChinhModule {}
