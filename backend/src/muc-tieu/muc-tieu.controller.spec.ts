import { Test, TestingModule } from '@nestjs/testing';
import { MucTieuController } from './muc-tieu.controller.js';
import { MucTieuService } from './muc-tieu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('MucTieuController', () => {
  let controller: MucTieuController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MucTieuController],
      providers: [
        MucTieuService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    controller = module.get<MucTieuController>(MucTieuController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
