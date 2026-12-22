import { Test, TestingModule } from '@nestjs/testing';
import { MucTieuController } from './muc-tieu.controller.js';
import { MucTieuService } from './muc-tieu.service.js';

describe('MucTieuController', () => {
  let controller: MucTieuController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MucTieuController],
      providers: [MucTieuService],
    }).compile();

    controller = module.get<MucTieuController>(MucTieuController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
