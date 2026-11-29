import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { TepTinController } from './tep-tin.controller.js';
import { TepTinService } from './tep-tin.service.js';
import { StorageService } from '../storage/storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('TepTinController', () => {
  let controller: TepTinController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TepTinController],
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

    controller = module.get<TepTinController>(TepTinController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
