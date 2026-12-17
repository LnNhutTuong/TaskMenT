import { Module } from '@nestjs/common';
import { StorageService } from './storage.service.js';
import { StorageProvider } from './storage-provider.interface.js';
import { R2StorageProvider } from './r2-storage.provider.js';
@Module({
  providers: [StorageService, {provide: StorageProvider, useClass: R2StorageProvider}],
  exports: [StorageService, StorageProvider],
})
export class StorageModule {}
