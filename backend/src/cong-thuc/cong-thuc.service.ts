import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCongThucDto } from './dto/create-cong-thuc.dto.js';
import { UpdateCongThucDto } from './dto/update-cong-thuc.dto.js';
import { PermissionService } from '../permission/permission.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';
import { BoTinhCongThucService } from './bo-tinh-cong-thuc.service.js';
import { QueryCongThucDto } from './dto/query-cong-thuc.dto.js';
import { Prisma } from '../generated/prisma/client.js';
@Injectable()
export class CongThucService {  

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionSerive: PermissionService,
    private readonly boTinhCongThucService: BoTinhCongThucService,
  ){}

  async timCongThuc(congThucId: string){
    const congThuc = await this.prisma.congThuc.findUnique({
      where:{
        id: congThucId
      }
    })

    if(!congThuc){
      throw new NotFoundException("Không tìm thấy công thức này");
    }

    return congThuc
  }

  async create(dto: CreateCongThucDto, userId: string) {
    const boPhan = await this.prisma.boPhan.findUnique({
      where:{
        id: dto.boPhanId,
        ngungHoatDong: false
      }
    })

    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận này");
    }

    await this.permissionSerive.kiemTraQuyenTrongBoPhan(userId, QUYEN.CONG_THUC_TAO, boPhan.id);

    this.boTinhCongThucService.kiemTraBieuThuc(dto.bieuThuc)

    const capApDung = dto.capApDung ?? 'NHIEM_VU';
    if (capApDung === 'NHIEM_VU') {
      await this.kiemTraChiSoCongThuc(boPhan.id, dto.bieuThuc);
    }

    if(dto.bieuThucToiDa){
      this.boTinhCongThucService.kiemTraBieuThuc(dto.bieuThucToiDa)
      if (capApDung === 'NHIEM_VU') {
        await this.kiemTraChiSoCongThuc(boPhan.id, dto.bieuThucToiDa);
      }
    }

    return this.prisma.congThuc.create({
      data:{
        ...dto
      }
    })
  }

  async findAll(query: QueryCongThucDto, userId: string) {
    const laAdmin = await this.permissionSerive.laAdmin(userId);

    const where: Prisma.CongThucWhereInput = {
      boPhan: {
        ngungHoatDong: false,
      },
    };

    if (query.boPhanId) {
      await this.permissionSerive.kiemTraQuyenTrongBoPhan(
        userId,
        QUYEN.CONG_THUC_XEM,
        query.boPhanId,
      );

      where.AND = [
        {
          boPhan: {
            id: query.boPhanId,
          },
        },
      ];
    } else if (!laAdmin) {
      const listBoPhan =
        await this.permissionSerive.layBoPhanCoQuyen(
          userId,
          QUYEN.CONG_THUC_XEM,
        );

      where.boPhanId = {
        in: listBoPhan,
      };
    }

    if (query.capApDung) {
      where.capApDung = query.capApDung;
    }

    if (query.tuKhoa) {
      where.ten = {
        contains: query.tuKhoa,
        mode: 'insensitive',
      };
    }

    const [data, count] = await Promise.all([
      this.prisma.congThuc.findMany({
        where,
        include: {
          boPhan: {
            select: {
              id: true,
              ma: true,
              ten: true,
            },
          },
          _count: {
            select: {
              nhiemVu: true,
              cauHinhKy: true,
            },
          },
        },
      }),

      this.prisma.congThuc.count({ where }),
    ]);

    return { data, count };
  }

  async findOne(congThucId: string, userId: string) {
    const congThuc = await this.timCongThuc(congThucId);

    await this.permissionSerive.kiemTraQuyenTrongBoPhan(userId, QUYEN.CONG_THUC_XEM, congThuc.boPhanId);

    return congThuc;
  }

  async update(congThucId: string, dto: UpdateCongThucDto, userId: string) {
    const congThuc = await this.timCongThuc(congThucId);
    
    await this.permissionSerive.kiemTraQuyenTrongBoPhan(userId, QUYEN.CONG_THUC_SUA, congThuc.boPhanId);

    const capApDung = dto.capApDung ?? congThuc.capApDung;
    const bieuThuc = dto.bieuThuc ?? congThuc.bieuThuc;

    const bieuThucToiDa = dto.bieuThucToiDa !== undefined ? dto.bieuThucToiDa : congThuc.bieuThucToiDa;

    if(dto.bieuThuc !== undefined){
      this.boTinhCongThucService.kiemTraBieuThuc(dto.bieuThuc);
    }

    if(dto.bieuThucToiDa != null){
      this.boTinhCongThucService.kiemTraBieuThuc(dto.bieuThucToiDa);
    }

    const doiBieuThuc =
      dto.bieuThuc !== undefined ||
      dto.bieuThucToiDa !== undefined ||
      dto.capApDung !== undefined;
    if (doiBieuThuc && capApDung === 'NHIEM_VU') {
      await this.kiemTraChiSoCongThuc(congThuc.boPhanId, bieuThuc);
      if (bieuThucToiDa) {
        await this.kiemTraChiSoCongThuc(congThuc.boPhanId, bieuThucToiDa);
      }
    }

    let phienBanMoi: boolean;

    if (dto.bieuThuc !== undefined && dto.bieuThuc !== congThuc.bieuThuc ||
        dto.bieuThucToiDa !== undefined && dto.bieuThucToiDa !== congThuc.bieuThucToiDa){
          phienBanMoi = true;
        } else{
          phienBanMoi = false;
        }

    return this.prisma.congThuc.update({
      where:{
        id: congThuc.id
      },
      data:{
        ...dto,
        phienBan: phienBanMoi ? {increment: 1} : undefined
      }
    })
  }

  private async kiemTraChiSoCongThuc(boPhanId: string, bieuThuc: string) {
    const bien = this.boTinhCongThucService.trichXuatBien(bieuThuc);
    if (bien.length === 0) return;

    const chiSo = await this.prisma.chiSo.findMany({
      where: { boPhanId, khoa: { in: bien } },
      select: { khoa: true },
    });
    if (chiSo.length !== bien.length) {
      throw new BadRequestException(
        'Biểu thức có chỉ số chưa được khai báo trong bộ phận này',
      );
    }
  }

  async remove(congThucId: string, userId: string) {
    const congThuc = await this.timCongThuc(congThucId);

    await this.permissionSerive.kiemTraQuyenTrongBoPhan(userId, QUYEN.CONG_THUC_XOA, congThuc.boPhanId);

    const nv = await this.prisma.nhiemVu.findFirst({
      where:{
        congThucId: congThuc.id
      }
    })

    const ch = await this.prisma.cauHinhKyBoPhan.findFirst({
      where:{
        congThucKyId: congThuc.id
      }
    })

    if(nv || ch) {
      throw new BadRequestException("Không thể xáo công thức đang được sử dụng");
    }

    return this.prisma.congThuc.delete({
      where:{
        id: congThuc.id
      }
    })
  }
}
