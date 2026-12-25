import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuController } from './nhiem-vu.controller.js';
import { NhiemVuService } from './nhiem-vu.service.js';

describe('NhiemVuController', () => {
  let controller: NhiemVuController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NhiemVuController],
      providers: [NhiemVuService],
    }).compile();

    controller = module.get<NhiemVuController>(NhiemVuController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
