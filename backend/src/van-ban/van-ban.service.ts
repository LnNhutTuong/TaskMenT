import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateVanBanDto } from './dto/create-van-ban.dto.js';
import { UpdateVanBanDto } from './dto/update-van-ban.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryVanBanDto } from './dto/query-van-ban.dto.js';
import { TrangThaiVanBan } from '../generated/prisma/enums.js';
import { StorageService } from '../storage/storage.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';
import { Prisma } from '../generated/prisma/client.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class VanBanService {

  private soNgayVanBanDuocAn: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly permissionService: PermissionService,
    private readonly configService: ConfigService,
  ){
    this.soNgayVanBanDuocAn = Number(this.configService.getOrThrow('SO_NGAY_VAN_BAN_DUOC_AN'));
  }

  private async timVanBan(vanBanId: string){
    const vanBan = await this.prisma.vanBan.findUnique({
      where:{
        id: vanBanId
      }
    })

    if(!vanBan){
      throw new NotFoundException("Không tìm thấy văn bản này");
    }

    return vanBan;
  }

  private async coQuyenCapNhat(vanBan: { boPhanQuanLyId: string | null }, userId: string): Promise<boolean>{
    if(vanBan.boPhanQuanLyId === null){
      return await this.permissionService.laAdmin(userId);
    }
    return await this.permissionService.coQuyenTrongBoPhan(userId, QUYEN.VAN_BAN_CAP_NHAT, vanBan.boPhanQuanLyId);
  }

  private async kiemTraDuocXem(vanBan: {boPhanQuanLyId: string | null, trangThai: TrangThaiVanBan}, userId: string){
      if(vanBan.trangThai === TrangThaiVanBan.DA_AN){
        const quyen = await this.coQuyenCapNhat(vanBan, userId);
        if(!quyen){
          throw new NotFoundException("Không tìm thấy văn bản này");
      }
    }
  }
 
  async create(dto: CreateVanBanDto, userId: string) {

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.VAN_BAN_TAI_LEN, dto.boPhanQuanLyId)

    const tepTin = await this.prisma.tepTin.findUnique({
      where:{
        id: dto.tepTinId,
        nguoiTaiLenId: userId,
        vanBan:{
          none:{}
        },
      }
    })

    if(!tepTin){
      throw new NotFoundException("Không tìm thấy tệp tin này");
    }

    if(tepTin.mimeType !== "application/pdf" ){
      throw new BadRequestException(`Định dạng tệp không hợp lệ ${tepTin.mimeType}, chỉ hỗ trợ PDF`);
    }

    const loaiVanBan = await this.prisma.loaiVanBan.findUnique({
      where:{
        id: dto.loaiVanBanId,
        dangDung: true
      }
    })

    if(!loaiVanBan){
      throw new NotFoundException("Không tìm thấy loại văn bản này");
    }

    const boPhan = await this.prisma.boPhan.findUnique({
        where:{
          id: dto.boPhanQuanLyId,
          ngungHoatDong: false
        }
      }
    );
      
    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận này")
    }

    return this.prisma.vanBan.create({
      data: {
        tepTinId: tepTin.id,
        loaiVanBanId: loaiVanBan.id,
        boPhanQuanLyId: dto.boPhanQuanLyId,
        soHieu: dto.soHieu,
        trichYeu: dto.trichYeu,
        coQuanBanHanh: dto.coQuanBanHanh,
        ngayBanHanh: dto.ngayBanHanh ? new Date(dto.ngayBanHanh) : undefined,
        nguoiTaiLenId: userId
      }
    })
  }

  async findAll(query: QueryVanBanDto, userId: string){
    const {tuKhoa, loaiVanBanId, boPhanQuanLyId, trangThai, tuNgay, denNgay, page, limit} = query;

    let ngayBanHanh: { gte?: Date; lt?: Date } | undefined

    if (tuNgay || denNgay) {
      ngayBanHanh = {}
      if (tuNgay){
        ngayBanHanh.gte = new Date(tuNgay)
      }
      if (denNgay) {
        const hetNgay = new Date(denNgay)
        hetNgay.setDate(hetNgay.getDate() + 1)
        ngayBanHanh.lt = hetNgay
      }
    }

    const laAdmin = await this.permissionService.laAdmin(userId);
    const dsBoPhanCapNhat = laAdmin
      ? undefined
      : await this.permissionService.layBoPhanCoQuyen(userId, QUYEN.VAN_BAN_CAP_NHAT);

    let gioiHan: string[] | undefined;

    if(trangThai === TrangThaiVanBan.DA_AN && dsBoPhanCapNhat){
      if(dsBoPhanCapNhat.length === 0){
        throw new ForbiddenException("Không có quyền xem văn bản này")
      }
      if(boPhanQuanLyId){
        gioiHan = dsBoPhanCapNhat.filter(id => id === boPhanQuanLyId)
      }else{
        gioiHan = dsBoPhanCapNhat;
      }
    }

    const where: Prisma.VanBanWhereInput = {
      trangThai: trangThai ?? {not: TrangThaiVanBan.DA_AN},
          OR: tuKhoa ? [
            { soHieu: { contains: tuKhoa, mode: 'insensitive' } },
            { trichYeu: { contains: tuKhoa, mode: 'insensitive' } },
          ] : undefined,
          loaiVanBanId: loaiVanBanId,
          boPhanQuanLyId: gioiHan ? { in: gioiHan } : boPhanQuanLyId,
          ngayBanHanh: ngayBanHanh,
    }
    
    const[dsVanBan, total, countHieuLuc, countHetHieuLuc, countAn] = await Promise.all([ 
      this.prisma.vanBan.findMany({
        skip: page && limit ? (page - 1) * limit : 0,
        take: page && limit ? limit : undefined,
        where,
        orderBy: [{ 
          ngayBanHanh: { 
            sort: 'desc', 
            nulls: 'last' 
          } 
        }, { 
          id: 'desc' 
        }],
        include: { 
          loaiVanBan: { 
            select: { 
              id: true, 
              ten: true 
            } 
          }, 
          boPhanQuanLy: { 
            select: { 
              id: true, 
              ten: true 
            } 
          } 
        }
      }),
      this.prisma.vanBan.count({
        where,
      }),
      this.prisma.vanBan.count({
        where:{
          trangThai: TrangThaiVanBan.CON_HIEU_LUC
        }
      }),
      this.prisma.vanBan.count({
        where:{
          trangThai: TrangThaiVanBan.HET_HIEU_LUC
        }
      }),
      laAdmin
        ? this.prisma.vanBan.count({
            where: {
              trangThai: TrangThaiVanBan.DA_AN
            }
          })
        : dsBoPhanCapNhat && dsBoPhanCapNhat.length > 0
          ? this.prisma.vanBan.count({
              where: {
                trangThai: TrangThaiVanBan.DA_AN,
                boPhanQuanLyId: { in: dsBoPhanCapNhat }
              }
            })
          : Promise.resolve(0)
      ]
    )

    return {total, countHieuLuc, countHetHieuLuc, countAn, page, limit, dsVanBan}
  }

  async layLinkTai(vanBanId: string, userId: string){
    const vanBan = await this.prisma.vanBan.findUnique({
      where:{
        id: vanBanId
      },
      include:{
        tepTin: {
          select: {
            khoaLuuTru: true
          }
        }
      }
    })

    if(!vanBan){
      throw new NotFoundException("Không tìm thấy văn bản");
    }

    await this.kiemTraDuocXem(vanBan, userId);
    
    return { 
      linkTai: await this.storageService.layLinkTai(vanBan.tepTin.khoaLuuTru, 300) 
    }
  }

  async findOne(vanBanId: string, userId: string) {
    const vanBan = await this.prisma.vanBan.findUnique({
      where:{
        id: vanBanId
      },
      include:{
        boPhanQuanLy:{
          select:{
            id: true,
            ten: true
          }
        },
        loaiVanBan:{
          select:{
            id: true,
            ten: true
          }
        },
        tepTin:{
          select:{
            id: true,
            tenGoc: true,
            mimeType: true,
            kichThuoc: true,
          }
        },
      }
    })

    if(!vanBan){
      throw new NotFoundException("Không tìm thấy văn bản này")
    }

    await this.kiemTraDuocXem(vanBan, userId);

    return vanBan;
  }

  async update(vanBanId: string, dto: UpdateVanBanDto, userId: string) {
    const vanBan = await this.timVanBan(vanBanId);

    const coQuyen = await this.coQuyenCapNhat(vanBan, userId);

    if(!coQuyen){
      throw new ForbiddenException("Bạn không đủ thẩm quyền để thực hiện hành động này");
    }

    if(dto.boPhanQuanLyId && dto.boPhanQuanLyId !== vanBan.boPhanQuanLyId){

      await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.VAN_BAN_TAI_LEN, dto.boPhanQuanLyId);

      const boPhan = await this.prisma.boPhan.findUnique({
        where:{
          id: dto.boPhanQuanLyId,
          ngungHoatDong: false
        }
      })

      if(!boPhan){
        throw new NotFoundException("Không tìm thấy bộ phận này")
      }
    }

    if(dto.loaiVanBanId){
      const loaiVanBan = await this.prisma.loaiVanBan.findUnique({
        where:{
          id: dto.loaiVanBanId,
          dangDung: true
        }
      });

      if(!loaiVanBan){
        throw new NotFoundException("Không tìm thấy loại văn bản này");
      }
    }
    
    let anLuc: Date | null | undefined;

    if (dto.trangThai === TrangThaiVanBan.DA_AN) {
      anLuc = vanBan.trangThai === TrangThaiVanBan.DA_AN ? undefined : new Date();
    } else if (dto.trangThai !== undefined) {
      anLuc = vanBan.trangThai === TrangThaiVanBan.DA_AN ? null : undefined;
    }

    return this.prisma.vanBan.update({
      where:{
        id: vanBan.id,
      },
      data: { 
        ...dto, 
        anLuc,
        ngayBanHanh: dto.ngayBanHanh ? new Date(dto.ngayBanHanh) : undefined,
      }
    })
  }

  async donVanBanAn(){
    // Mốc thời gian dọn rác
    const moc = new Date(Date.now() - this.soNgayVanBanDuocAn * 24 * 60 * 60 * 1000)

    //Điều kiện dọn: quá số ngày ẩn, mồ côi.
    const dsVanBan = await this.prisma.vanBan.findMany({
      where:{
        trangThai: TrangThaiVanBan.DA_AN,
        anLuc:{
          lt: moc
        },
        nhiemVu:{
          none:{}
        },
        deTai:{
          none:{}
        },
      }
    })

    let don = 0 ;
    for(const vanBan of dsVanBan){
      try{
        const ketQua = await this.prisma.vanBan.deleteMany({
          where:{
              id: vanBan.id,
              trangThai: TrangThaiVanBan.DA_AN, 
              anLuc: { 
                lt: moc 
              }, 
              nhiemVu: { 
                none: {} 
              }, 
              deTai: { 
                none: {} 
              }
            }
          }
        )
        
        if(ketQua.count === 0){
          continue;
        }
        don++;
      }catch(e){
        console.log("Không dọn được: ", vanBan.id, e);
      }

    }

    return {don};

  } 


}
