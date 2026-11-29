import { Test, TestingModule } from '@nestjs/testing';
import { TepTinController } from './tep-tin.controller.js';
import { TepTinService } from './tep-tin.service.js';

describe('TepTinController', () => {
  let controller: TepTinController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TepTinController],
      providers: [TepTinService],
    }).compile();

    controller = module.get<TepTinController>(TepTinController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
