import { Test, TestingModule } from '@nestjs/testing';
import { ChiSoService } from './chi-so.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('ChiSoService', () => {
  let service: ChiSoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChiSoService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    service = module.get<ChiSoService>(ChiSoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
