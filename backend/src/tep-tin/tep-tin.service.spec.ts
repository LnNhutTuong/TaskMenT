import { Test, TestingModule } from '@nestjs/testing';
import { TepTinService } from './tep-tin.service.js';

describe('TepTinService', () => {
  let service: TepTinService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TepTinService],
    }).compile();

    service = module.get<TepTinService>(TepTinService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
