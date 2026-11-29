import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { TepTinService } from './tep-tin.service.js';
import { StorageService } from '../storage/storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('TepTinService', () => {
  let service: TepTinService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TepTinService,
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => 15 * 1024 * 1024 },
        },
        { provide: StorageService, useValue: {} },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    service = module.get<TepTinService>(TepTinService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
