import { Test, TestingModule } from '@nestjs/testing';
import { QuyTrinhController } from './quy-trinh.controller.js';
import { QuyTrinhService } from './quy-trinh.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('QuyTrinhController', () => {
  let controller: QuyTrinhController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuyTrinhController],
      providers: [
        QuyTrinhService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    controller = module.get<QuyTrinhController>(QuyTrinhController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
