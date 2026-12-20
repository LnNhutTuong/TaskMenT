import { Injectable } from '@nestjs/common';
import { StorageProvider } from './storage-provider.interface.js';

@Injectable()
export class MemoryStorageProvider extends StorageProvider {
  private kho: Map<string, Buffer> = new Map();

  async upload(key: string, file: Buffer, _mimeType: string): Promise<void> {
    this.kho.set(key, file);
  }

  async layLinkTai(key: string, _thoiGian: number): Promise<string> {
    return `https://test.local/${key}`;
  }

  async xoa(key: string): Promise<void> {
    this.kho.delete(key);
  }
}
