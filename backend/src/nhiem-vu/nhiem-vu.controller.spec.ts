import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { NhiemVuController } from './nhiem-vu.controller.js';
import { NhiemVuService } from './nhiem-vu.service.js';

describe('NhiemVuController', () => {
  let app: INestApplication;
  const user = { id: 'nguoi-dung-1', email: 'test@example.com', ten: null };
  const nhiemVuId = '94d38869-33a5-494a-90c7-fc1242541e19';
  const id = '37c0613b-635f-402b-8736-9f3a7b78e59c';
  const service = {
    lienKetKetQuaChinh: vi.fn(),
    goKetQuaChinh: vi.fn(),
    lienKetVanBan: vi.fn(),
    goVanBan: vi.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [NhiemVuController],
      providers: [{ provide: NhiemVuService, useValue: service }],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.useGlobalGuards({
      canActivate(ctx) {
        ctx.switchToHttp().getRequest<{ user: AuthUser }>().user = user;
        return true;
      },
    });
    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('khởi tạo được controller', () => {
    expect(app.get(NhiemVuController)).toBeDefined();
  });

  describe.each([
    { route: 'ket-qua-chinh', field: 'ketQuaChinhId', gan: service.lienKetKetQuaChinh, go: service.goKetQuaChinh },
    { route: 'van-ban', field: 'vanBanId', gan: service.lienKetVanBan, go: service.goVanBan },
  ])('$route', ({ route, field, gan, go }) => {
    const url = `/api/v1/nhiem-vu/${nhiemVuId}/${route}`;
    const dto = { [field]: id };
    const lienKet = { nhiemVuId, ...dto };

    it('POST chỉ dùng ID trong DTO và người dùng đang đăng nhập', async () => {
      gan.mockResolvedValueOnce(lienKet);
      await request(app.getHttpServer())
        .post(url)
        .send({ ...dto, userId: 'gia-mao', nhiemVuId: id })
        .expect(201, lienKet);
      expect(gan).toHaveBeenCalledWith(nhiemVuId, dto, user.id);
    });

    it.each([{}, { [field]: 'sai-uuid' }])('POST từ chối body %j', async (body) => {
      await request(app.getHttpServer()).post(url).send(body).expect(400);
      expect(gan).not.toHaveBeenCalled();
    });

    it('POST từ chối ID nhiệm vụ sai định dạng', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/nhiem-vu/sai-uuid/${route}`).send(dto).expect(400);
      expect(gan).not.toHaveBeenCalled();
    });

    it('DELETE truyền đúng cả hai ID từ đường dẫn và ID người dùng', async () => {
      go.mockResolvedValueOnce(lienKet);
      await request(app.getHttpServer()).delete(`${url}/${id}`).expect(200, lienKet);
      expect(go).toHaveBeenCalledWith(nhiemVuId, id, user.id);
    });

    it.each([
      `/api/v1/nhiem-vu/sai-uuid/${route}/${id}`,
      `${url}/sai-uuid`,
    ])('DELETE từ chối đường dẫn có ID không hợp lệ %s', async (path) => {
      await request(app.getHttpServer()).delete(path).expect(400);
      expect(go).not.toHaveBeenCalled();
    });
  });
});
