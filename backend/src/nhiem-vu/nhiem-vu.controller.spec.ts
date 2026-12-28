import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuController } from './nhiem-vu.controller.js';
import { NhiemVuService } from './nhiem-vu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { BoTinhCongThucService } from '../cong-thuc/bo-tinh-cong-thuc.service.js';

describe('NhiemVuController', () => {
  let controller: NhiemVuController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NhiemVuController],
      providers: [
        NhiemVuService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
        { provide: BoTinhCongThucService, useValue: {} },
      ],
    }).compile();

    controller = module.get<NhiemVuController>(NhiemVuController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
