import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateQuyTrinhDto } from './dto/quy-trinh/create-quy-trinh.dto.js';
import { UpdateQuyTrinhDto } from './dto/quy-trinh/update-quy-trinh.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';
import { saoChepQuyTrinhMauChoBoPhan } from './utils/sao-chep-quy-trinh-mau.util.js';
import { CreateBuocQuyTrinhDto } from './dto/buoc-quy-trinh/create-buoc-quy-trinh.dto.js';
import { UpdateBuocQuyTrinhDto } from './dto/buoc-quy-trinh/update-buoc-quy-trinh.dto.js';
import { ChuyenBuocDto } from './dto/chuyen-buoc/create-chuyen-buoc.dto.js';

@Injectable()
export class QuyTrinhService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService
  ){}

  private async timQuyTrinh(quyTrinhId: string){
    const quyTrinh = await this.prisma.quyTrinh.findUnique({
      where: { id: quyTrinhId },
    })

    if (!quyTrinh) {
      throw new NotFoundException(`Không tìm thấy quy trình`);
    }

    return quyTrinh;
  }

  private async kiemTraQuyTrinh(userId: string, boPhanId: string | null, maQuyen: string){
    const laAdmin = await this.permissionService.laAdmin(userId);

    if(boPhanId === null){
      if(maQuyen === QUYEN.QUY_TRINH_XEM){
        await this.permissionService.coQuyenToanHeThong(userId, maQuyen)
      }else{
        if(!laAdmin){
          throw new ForbiddenException("Chỉ quản trị viên được sửa quy trình mẫu");
        }
      }
    } else {
      await this.permissionService.kiemTraQuyenTrongBoPhan(userId, maQuyen, boPhanId);
    }
  }

  private async timBuocThuocQuyTrinh(quyTrinhId: string, buocId: string){
    const buoc = await this.prisma.buocQuyTrinh.findFirst({
      where:{
        id: buocId,
        quyTrinhId
      }
    })

    if(!buoc){
      throw new NotFoundException("Không tìm thấy bước này trong quy trình này");
    }

    return buoc;
  }

  private includeDayDu = {
    boPhan: {
      select:{
        id: true, ma: true, ten: true
      }
    },
    buoc: {
      orderBy: {
        thuTu: 'asc' as const
      },
      include:{
        _count: {
          select: {
            nhiemVuTong: true,
            nguoiThucHien: true
          }
        }
      }
    },
    chuyenBuoc: {
      include: {
        tuBuoc: {
          select: {
            id: true, ten: true, nhan: true
          }
        },
        denBuoc: {
          select: {
            id: true, ten: true, nhan: true
          }
        }
      }
    }
  }

  // ===========================
  // Quy Trình
  // ===========================
  async layQuyTrinhTheoBoPhan(boPhanId: string, userId: string){
    if(!boPhanId) throw new BadRequestException("Thiếu bộ phận");

    // Người được giao việc của bộ phận này cũng cần quy trình để đổi trạng thái
    const dangThucHien = boPhanId
      ? await this.prisma.nhiemVuNguoiThucHien.findFirst({
          where: {
            nguoiDungId: userId,
            nhiemVu: {
              boPhanQuanLyId: boPhanId,
              deletedAt: null,
              boPhanQuanLy: { ngungHoatDong: false },
            },
          },
        })
      : null;

    if(!dangThucHien){
      await this.kiemTraQuyTrinh(userId, boPhanId, QUYEN.QUY_TRINH_XEM);
    }

    const quyTrinh = await this.prisma.quyTrinh.findUnique({
      where: {
        boPhanId
      },
      include: this.includeDayDu,
    })
    
    if(!quyTrinh){
      throw new NotFoundException("Bộ phận này chưa có quy trình");
    }

    return quyTrinh;
  }

  async layQuyTrinhMau(){
    const quyTrinhMau = await this.prisma.quyTrinh.findFirst({
      where:{
        boPhanId: null
      },
      include: this.includeDayDu
    })

    if(!quyTrinhMau){
      throw new NotFoundException("Chưa có quy trình mẫu mặc định");
    }

    return quyTrinhMau;
  }

  async findOne(quyTrinhId: string, userId: string) {
    const quyTrinh = await this.timQuyTrinh(quyTrinhId);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_XEM)

    return this.prisma.quyTrinh.findUnique({
      where:{
        id: quyTrinhId
      },
      include: this.includeDayDu
    })
  }

  async update(quyTrinhId: string, dto: UpdateQuyTrinhDto, userId: string) {
    const quyTrinh = await this.timQuyTrinh(quyTrinhId);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_SUA);

    return this.prisma.quyTrinh.update({
      where:{
        id: quyTrinh.id
      },
      data: {
        ...dto
      }
    })

  }

  async khoiTaoChoBoPhan(boPhanId: string, userId: string){
    const boPhan = await this.prisma.boPhan.findUnique({
      where:{
        id: boPhanId
      }
    })

    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận này");
    }

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.QUY_TRINH_TAO, boPhanId);

    const quyTrinh = await this.prisma.$transaction(async (tx) => 
      await saoChepQuyTrinhMauChoBoPhan(tx, boPhanId)
    )

    return this.findOne(quyTrinh.id, userId);
  }

  // ===========================
  // Bước Quy Trình
  // ===========================

  private async kiemTraConBuocCuoi(quyTrinhId: string, buocId: string){
    const soBuocCuoiKhac = await this.prisma.buocQuyTrinh.count({
      where:{
        quyTrinhId,
        laBuocCuoi: true,
        id: {not: buocId}
      }
    })

    if(soBuocCuoiKhac === 0){
      throw new BadRequestException("Quy trình phải còn ít nhất một bước cuối");
    }
  }

  async themBuoc(quyTrinhId: string, dto: CreateBuocQuyTrinhDto, userId: string){
    const quyTrinh = await this.timQuyTrinh(quyTrinhId);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_TAO);

    try{
      return await this.prisma.$transaction(async (tx) => {
          if (dto.laBuocDau === true) {
            await tx.buocQuyTrinh.updateMany({
              where: { quyTrinhId, laBuocDau: true },
              data: { laBuocDau: false },
            });
          }

          return tx.buocQuyTrinh.create({
            data: { ...dto, quyTrinhId },
          });
        }
      );
    }catch(error: any){
      if(error.code === 'P2002'){
        throw new ConflictException('Tên bước đã tồn tại trong quy trình này');
      }
      throw error
    }
  }

  async suaBuoc(quyTrinhId: string, buocId: string, dto: UpdateBuocQuyTrinhDto, userId: string){
    const quyTrinh = await this.timQuyTrinh(quyTrinhId);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_SUA);

    const buoc = await this.timBuocThuocQuyTrinh(quyTrinhId, buocId);

    if(buoc.laBuocCuoi && dto.laBuocCuoi === false){
      await this.kiemTraConBuocCuoi(quyTrinhId, buoc.id);
    }

    try{
      return await this.prisma.$transaction(async (tx) => {
        if(dto.laBuocDau === true && buoc.laBuocDau === false){
          await tx.buocQuyTrinh.updateMany({
            where:{
              quyTrinhId,
              laBuocDau: true,
              id: {not: buocId}
            },
            data:{
              laBuocDau: false
            }
          })
        }

        return tx.buocQuyTrinh.update({
          where:{
            id: buoc.id
          },
          data:{
            ...dto
          }
        })
      })
    }catch(error: any){
      if(error.code === 'P2002'){
        throw new ConflictException('Tên bước đã tồn tại trong quy trình này')
      }
      throw error
    }
  }

  async xoaBuoc(quyTrinhid: string, buocId: string, userId: string){
    const quyTrinh = await this.timQuyTrinh(quyTrinhid);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_XOA);

    const buoc = await this.timBuocThuocQuyTrinh(quyTrinh.id, buocId);

    const nv = await this.prisma.nhiemVu.findFirst({
      where:{
        buocQuyTrinhId: buoc.id
      }
    })

    const nvth = await this.prisma.nhiemVuNguoiThucHien.findFirst({
      where:{
        buocQuyTrinhId: buocId
      }
    })


    if(nv || nvth){
      throw new BadRequestException("Không thể xóa bước đang sử dụng trong nhiệm vụ");
    }

    if(buoc.laBuocDau){
      throw new BadRequestException("Không thể xóa bước đầu, hãy thay bứớc khác làm bước đầu trước");
    }

    if(buoc.laBuocCuoi){
      await this.kiemTraConBuocCuoi(quyTrinh.id, buoc.id);
    }

    return this.prisma.buocQuyTrinh.delete({
      where:{
        id: buoc.id
      }
    })
  }

  // ===============
  // Chuyển bước
  // ===============
  async themChuyenbuoc(quyTrinhId: string, dto: ChuyenBuocDto, userId: string){
    const quyTrinh = await this.timQuyTrinh(quyTrinhId);

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_TAO);

    if(dto.tuBuocId === dto.denBuocId){
      throw new BadRequestException("Bước nguồn và bước đích không được trùng nhau");
    }

    await this.timBuocThuocQuyTrinh(quyTrinh.id, dto.tuBuocId);
    await this.timBuocThuocQuyTrinh(quyTrinh.id, dto.denBuocId);

    try{
      return await this.prisma.chuyenBuoc.create({
        data:{
          quyTrinhId,
          ...dto
        }
      })
    }catch(error: any){
      if(error.code === 'P2002'){
        throw new ConflictException("Chuyển bước này đã tồn tại");
      }
      throw error;
    }
    
  }

  async xoaChuyenBuoc(quyTrinhId: string, chuyenBuocId: string, userId: string){
    const quyTrinh = await this.timQuyTrinh(quyTrinhId)

    await this.kiemTraQuyTrinh(userId, quyTrinh.boPhanId, QUYEN.QUY_TRINH_XOA);

    const chuyenBuoc = await this.prisma.chuyenBuoc.findUnique({
      where:{
        id: chuyenBuocId,
        quyTrinhId
      }
    })

    if(!chuyenBuoc){
      throw new NotFoundException("Không tìm thấy chuyển bước");
    }

    return this.prisma.chuyenBuoc.delete({
      where:{
        id: chuyenBuocId
      }
    })

  }
}
