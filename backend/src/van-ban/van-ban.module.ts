import { Module } from '@nestjs/common';
import { VanBanService } from './van-ban.service.js';
import { VanBanController } from './van-ban.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { PermissionModule } from '../permission/permission.module.js';
import { ConfigModule } from '@nestjs/config';

@Module({
  controllers: [VanBanController],
  providers: [VanBanService],
  imports: [PrismaModule, 
    StorageModule,
    PermissionModule,
    ConfigModule,
    PermissionModule
  ]
})
export class VanBanModule {}
