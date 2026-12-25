import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuService } from './nhiem-vu.service.js';

describe('NhiemVuService', () => {
  let service: NhiemVuService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NhiemVuService],
    }).compile();

    service = module.get<NhiemVuService>(NhiemVuService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
