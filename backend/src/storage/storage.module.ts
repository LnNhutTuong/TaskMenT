import { Module } from '@nestjs/common';
import { StorageService } from './storage.service.js';
import { StorageProvider } from './storage-provider.interface.js';
import { B2StorageProvider } from './b2-storage.provider.js';
@Module({
  providers: [StorageService, {provide: StorageProvider, useClass: B2StorageProvider}],
  exports: [StorageService, StorageProvider],
})
export class StorageModule {}
