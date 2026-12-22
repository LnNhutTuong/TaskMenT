import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateKetQuaChinhDto } from './dto/create-ket-qua-chinh.dto.js';
import { UpdateKetQuaChinhDto } from './dto/update-ket-qua-chinh.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

@Injectable()
export class KetQuaChinhService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService
  ){}

  async timMucTieuHoatDong(mucTieuId: string){
    const mucTieu = await this.prisma.mucTieu.findUnique({
      where:{
        id: mucTieuId,
        deletedAt: null,
      },
      include:{
        boPhan:{
          select:{
            id: true
          }
        }
      }
    })

    if(!mucTieu){
      throw new NotFoundException("Không tìm thấy mục tiêu");
    }

    return mucTieu
  }

  async timKetQuaChinh(ketQuaChinhId: string){
      const ketQuaChinh = await this.prisma.ketQuaChinh.findUnique({
        where:{
          id: ketQuaChinhId
        },
        include:{
          mucTieu: { 
            select: {
               id: true, boPhanId: true, deletedAt: true 
            } 
          }
        }
      })

      if(!ketQuaChinh || ketQuaChinh.mucTieu.deletedAt !== null){
        throw new NotFoundException('Không tìm thấy kết quả chính')
      }

      return ketQuaChinh;
  }

  async kiemTraGiaTri(giaTriBatDau: number, giaTriMucTieu: number){
    if(giaTriMucTieu === giaTriBatDau){
      throw new BadRequestException('Giá trị mục tiêu phải khác giá trị bắt đầu')
    }
  }

  async create(dto: CreateKetQuaChinhDto, userId: string) {
    const mucTieu = await this.timMucTieuHoatDong(dto.mucTieuId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_TAO, mucTieu.boPhanId);

    const giaTriBatDau = dto.giaTriBatDau ?? 0;

    await this.kiemTraGiaTri(giaTriBatDau, dto.giaTriMucTieu);

    return await this.prisma.ketQuaChinh.create({
      data:{
        ...dto,
        giaTriHienTai: giaTriBatDau,
      }
    })
  }

  async findAllByMucTieu(mucTieuId: string, userId: string) {
    const mucTieu = await this.timMucTieuHoatDong(mucTieuId);
    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_XEM, mucTieu.boPhanId);

    return await this.prisma.ketQuaChinh.findMany({
      where:{
        mucTieuId
      },
      orderBy:{
        createdAt: 'asc'
      }
    })
  }

  async findOne(ketQuaChinhId: string, userId: string) {
    const ketQuaChinh = await this.timKetQuaChinh(ketQuaChinhId);
    
    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_XEM, ketQuaChinh.mucTieu.boPhanId);

    return this.prisma.ketQuaChinh.findUnique({
      where:{
        id: ketQuaChinh.id
      }
    })
  }

  async update(ketQuaChinhId: string, dto: UpdateKetQuaChinhDto, userId: string) {
    const ketQuaChinh = await this.timKetQuaChinh(ketQuaChinhId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_SUA, ketQuaChinh.mucTieu.boPhanId);

    if(dto.giaTriBatDau !== undefined || dto.giaTriMucTieu !== undefined){
      await this.kiemTraGiaTri(dto.giaTriBatDau ?? ketQuaChinh.giaTriBatDau , dto.giaTriMucTieu ?? ketQuaChinh.giaTriMucTieu);
    }

    return this.prisma.ketQuaChinh.update({
      where:{
        id: ketQuaChinh.id
      },
      data:{
        ...dto
      }
    })

  }

  async remove(ketQuaChinhId: string, userId: string) {
    const ketQuaChinh = await this.timKetQuaChinh(ketQuaChinhId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_XOA, ketQuaChinh.mucTieu.boPhanId);

    const nhiemVuKetQuaChinh = await this.prisma.nhiemVuKetQuaChinh.findFirst({
      where:{
        ketQuaChinhId,
      }
    })
    if(nhiemVuKetQuaChinh){
      throw new BadRequestException('Không thể xóa kết quả chính đang liên kết với nhiệm vụ');
    }

    return await this.prisma.ketQuaChinh.delete({
      where:{
        id: ketQuaChinh.id
      },
    })
  }
}
