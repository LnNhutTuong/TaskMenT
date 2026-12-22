import { Test, TestingModule } from '@nestjs/testing';
import { KetQuaChinhController } from './ket-qua-chinh.controller.js';
import { KetQuaChinhService } from './ket-qua-chinh.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('KetQuaChinhController', () => {
  let controller: KetQuaChinhController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [KetQuaChinhController],
      providers: [
        KetQuaChinhService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    controller = module.get<KetQuaChinhController>(KetQuaChinhController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
