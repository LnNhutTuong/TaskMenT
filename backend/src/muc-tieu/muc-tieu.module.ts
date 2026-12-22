import { Module } from '@nestjs/common';
import { MucTieuService } from './muc-tieu.service.js';
import { MucTieuController } from './muc-tieu.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';
@Module({
  imports: [PrismaModule, PermissionModule],
  controllers: [MucTieuController],
  providers: [MucTieuService],
})
export class MucTieuModule {}
