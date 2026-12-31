import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMucTieuDto } from './dto/create-muc-tieu.dto.js';
import { UpdateMucTieuDto } from './dto/update-muc-tieu.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';
import { QueryMucTieuDto } from './dto/query-muc-tieu.dto.js';
import { tinhTienDoKetQuaChinh, tinhTienDoMucTieu } from '../ket-qua-chinh/utils/tinh-tien-do.util.js';

@Injectable()
export class MucTieuService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService 
  ){}

  async timMucTieu(id: string){
    const mucTieu = await this.prisma.mucTieu.findFirst({
      where:{
        id, deletedAt: null
      }
    })

    if(!mucTieu){
      throw new NotFoundException("Không tìm thấy mục tiêu");
    }

    return mucTieu;
  }

  async kiemTraKhoangNgay(ngayBatDau?: string | Date | null, ngayKetThuc?: string | Date | null){
    if(ngayBatDau && ngayKetThuc && new Date(ngayKetThuc) < new Date(ngayBatDau)){
      throw new BadRequestException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
    }
  }  

  async create(dto: CreateMucTieuDto, userId: string) {

    const boPhan = await this.prisma.boPhan.findUnique({
      where:{
        id: dto.boPhanId,
        ngungHoatDong: false
      }
    })

    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận");
    }

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.MUC_TIEU_TAO, boPhan.id);

    await this.kiemTraKhoangNgay(dto.ngayBatDau, dto.ngayKetThuc);
    
    return this.prisma.mucTieu.create({
      data:{
        ...dto,
        ngayBatDau: dto.ngayBatDau ? new Date(dto.ngayBatDau) : undefined,
        ngayKetThuc: dto.ngayKetThuc ? new Date(dto.ngayKetThuc) : undefined,
      }
    })

  }

  async findAll(query: QueryMucTieuDto, userId: string) {
    const laAdmin = await this.permissionService.laAdmin(userId);

    let where = {};

    if(query.boPhanId){
      await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.MUC_TIEU_XEM, query.boPhanId)
      where = {
        boPhanId: query.boPhanId,
      }
    } else if(!laAdmin){
      const listBoPhan = await this.permissionService.layBoPhanCoQuyen(userId, QUYEN.MUC_TIEU_XEM);
      where = {
        ...where,
        boPhanId:{
          in: listBoPhan
        }
      }
    }

    if(query.tuKhoa){
      where = {
        ...where,
        OR:[
          {tieuDe:{
          contains: query.tuKhoa,
          mode: 'insensitive'
        }},{
          moTa:{
          contains: query.tuKhoa,
          mode: 'insensitive'
        }
        }
        ]
        
      }
    }

    const [data, count] = await Promise.all([
      this.prisma.mucTieu.findMany({
        where: {
          ...where,
          deletedAt: null,
          boPhan: {
            ngungHoatDong: false,
          },
        },
        include: {
          boPhan: {
            select: {
              id: true,
              ten: true,
              ma: true,
            },
          },
          ketQuaChinh:{
            select:{
              giaTriBatDau: true,
              giaTriHienTai: true,
              giaTriMucTieu: true
            }
          },
          _count: {
            select: {
              ketQuaChinh: true,
            },
          },
          
        },
      }),
      this.prisma.mucTieu.count({
        where: {
          ...where,
          deletedAt: null,
          boPhan: {
            ngungHoatDong: false,
          },
        },
      }),
    ]);

    const dataDaXuLy = data.map((mt) => {
      const { ketQuaChinh, ...mucTieu } = mt;

      return {
          ...mucTieu,
          tienDo: tinhTienDoMucTieu(ketQuaChinh),
      };
    });

    return {
        data: dataDaXuLy,
        count,
    };
  }

  async findOne(mucTieuId: string, userId: string) {
      const mucTieu = await this.timMucTieu(mucTieuId);

      await this.permissionService.kiemTraQuyenTrongBoPhan(
          userId,
          QUYEN.MUC_TIEU_XEM,
          mucTieu.boPhanId
      );

      const data = await this.prisma.mucTieu.findUnique({
          where: {
              id: mucTieu.id,
          },
          include: {
              boPhan: {
                  select: {
                      id: true,
                      ten: true,
                      ma: true,
                  },
              },
              ketQuaChinh: true,
          },
      });

      if (!data) {
          throw new NotFoundException('Không tìm thấy mục tiêu');
      }

      const ketQuaChinh = data.ketQuaChinh;

      return {
          ...data,
          ketQuaChinh: ketQuaChinh.map((kr) => ({...kr, tienDo: tinhTienDoKetQuaChinh(kr.giaTriBatDau, kr.giaTriHienTai, kr.giaTriMucTieu)})),
          tienDo: tinhTienDoMucTieu(ketQuaChinh),
      };
  }

  async update(mucTieuId: string, dto: UpdateMucTieuDto, userId: string) {
    const mucTieu = await this.timMucTieu(mucTieuId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.MUC_TIEU_SUA, mucTieu.boPhanId);

    if (dto.ngayBatDau || dto.ngayKetThuc) {
      const ngayBatDau = dto.ngayBatDau !== undefined ? dto.ngayBatDau : mucTieu.ngayBatDau;
      const ngayKetThuc = dto.ngayKetThuc !== undefined ? dto.ngayKetThuc : mucTieu.ngayKetThuc;
      await this.kiemTraKhoangNgay(ngayBatDau, ngayKetThuc);
    }

    return this.prisma.mucTieu.update({
      where:{
        id: mucTieu.id
      },
      data:{
        ...dto,
        ngayBatDau: dto.ngayBatDau !== undefined ? (dto.ngayBatDau ? new Date(dto.ngayBatDau) : null) : undefined,
        ngayKetThuc: dto.ngayKetThuc !== undefined ? (dto.ngayKetThuc? new Date(dto.ngayKetThuc) : null) : undefined
      }
    })
  }

  async remove(mucTieuId: string, userId: string) {
    const mucTieu = await this.timMucTieu(mucTieuId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.MUC_TIEU_XOA, mucTieu.boPhanId);

    const nhiemVuKetQuaChinh = await this.prisma.nhiemVuKetQuaChinh.findFirst({ 
      where: { 
        ketQuaChinh: { 
          mucTieuId: mucTieu.id
        } 
      } 
    })

    if(nhiemVuKetQuaChinh){
      throw new BadRequestException('Không thể xóa mục tiêu vì có kết quả chính đang liên kết với nhiệm vụ')
    }

    return this.prisma.mucTieu.update({ 
      where: {
        id: mucTieu.id 
      },
      data: { 
        deletedAt: new Date() 
      } 
    })
  }
}
