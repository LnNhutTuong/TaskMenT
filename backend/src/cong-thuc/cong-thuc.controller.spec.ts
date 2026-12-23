import { Test, TestingModule } from '@nestjs/testing';
import { CongThucController } from './cong-thuc.controller.js';
import { CongThucService } from './cong-thuc.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { BoTinhCongThucService } from './bo-tinh-cong-thuc.service.js';

describe('CongThucController', () => {
  let controller: CongThucController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CongThucController],
      providers: [
        CongThucService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
        { provide: BoTinhCongThucService, useValue: {} },
      ],
    }).compile();

    controller = module.get<CongThucController>(CongThucController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
