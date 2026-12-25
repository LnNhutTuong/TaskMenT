import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuService } from './nhiem-vu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';

describe('NhiemVuService', () => {
  let service: NhiemVuService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NhiemVuService,
        { provide: PrismaService, useValue: {} },
        { provide: PermissionService, useValue: {} },
      ],
    }).compile();

    service = module.get<NhiemVuService>(NhiemVuService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
