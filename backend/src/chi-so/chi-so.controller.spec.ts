import { Test, TestingModule } from '@nestjs/testing';
import { ChiSoController } from './chi-so.controller.js';
import { ChiSoService } from './chi-so.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('ChiSoController', () => {
  let controller: ChiSoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChiSoController],
      providers: [
        ChiSoService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    controller = module.get<ChiSoController>(ChiSoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
