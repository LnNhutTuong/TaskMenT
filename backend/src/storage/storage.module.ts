import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service.js';
import { StorageProvider } from './storage-provider.interface.js';
import { R2StorageProvider } from './r2-storage.provider.js';
import { MemoryStorageProvider } from './memory-storage.provider.js';

@Module({
  providers: [
    StorageService,
    {
      provide: StorageProvider,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        if (config.get('NODE_ENV') === 'test') {
          return new MemoryStorageProvider();
        }
        return new R2StorageProvider(config);
      },
    },
  ],
  exports: [StorageService, StorageProvider],
})
export class StorageModule {}
