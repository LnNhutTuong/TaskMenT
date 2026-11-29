import { Module } from '@nestjs/common';
import { TepTinService } from './tep-tin.service.js';
import { TepTinController } from './tep-tin.controller.js';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module.js';
import { StorageModule } from '../storage/storage.module.js';

@Module({
  imports: [MulterModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      limits: {
        fileSize: Number(config.getOrThrow('STORAGE_MAX_BYTES'))
      }
    })
  }), PrismaModule, StorageModule],
  controllers: [TepTinController],
  providers: [TepTinService],
})
export class TepTinModule {}
