import { Module } from '@nestjs/common';
import { ChiSoService } from './chi-so.service.js';
import { ChiSoController } from './chi-so.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PermissionModule } from '../permission/permission.module.js';

@Module({
  imports:[PrismaModule,PermissionModule],
  controllers: [ChiSoController],
  providers: [ChiSoService],
})
export class ChiSoModule {}
