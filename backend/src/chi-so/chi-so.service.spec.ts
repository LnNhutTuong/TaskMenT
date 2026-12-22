import { Test, TestingModule } from '@nestjs/testing';
import { ChiSoService } from './chi-so.service.js';

describe('ChiSoService', () => {
  let service: ChiSoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ChiSoService],
    }).compile();

    service = module.get<ChiSoService>(ChiSoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
