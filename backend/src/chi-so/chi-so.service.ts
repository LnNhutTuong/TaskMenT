import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateChiSoDto } from './dto/create-chi-so.dto.js';
import { UpdateChiSoDto } from './dto/update-chi-so.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';
import { QueryChiSoDto } from './dto/query-chi-so.dto.js';
import { CapApDungCongThuc } from '../generated/prisma/enums.js';

@Injectable()
export class ChiSoService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService,
  ){}

  private async timChiSo(id: string){
    const chiSo = await this.prisma.chiSo.findUnique({
      where:{
        id
      }
    })

    if(!chiSo){
      throw new NotFoundException("Không tìm thấy chỉ số");
    }

    return chiSo;
  }

  async create(dto: CreateChiSoDto, userId: string) {
    
      const boPhan = await this.prisma.boPhan.findUnique({
        where:{
          id: dto.boPhanId,
          ngungHoatDong: false
        }
      })

      if(!boPhan){
        throw new NotFoundException("Không tìm thấy bộ phận này");
      }

      await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.CHI_SO_TAO, boPhan.id);

    try{
      return await this.prisma.chiSo.create({
        data:{
          ...dto
        }
      })

    }catch(error: any){
      if (error.code === 'P2002'){
        throw new ConflictException('Mã khóa chỉ số đã tồn tại trong bộ phận này')
      }
      throw error;
    }
        

  }

  async findAll(query: QueryChiSoDto, userId: string) {

    const laAdmin = await this.permissionService.laAdmin(userId);
    let where = {};

    if(query.boPhanId){

      await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.CHI_SO_XEM, query.boPhanId)

      where = { 
        ...where
        ,boPhanId: query.boPhanId }
    }else if(!laAdmin){
      const listBoPhan = await this.permissionService.layBoPhanCoQuyen(userId, QUYEN.CHI_SO_XEM);
      where = {
        ...where,
        boPhanId:{
          in: listBoPhan
        }
      }
    }

    if(query.nhom){
      where = {
        ...where,
        nhom: query.nhom
      }
    }

    if(query.tuKhoa){
      where = {
        ...where,
        OR: [{
          ten:{
            contains: query.tuKhoa,
            mode: 'insensitive'
          }}, {
          khoa:{
            contains: query.tuKhoa,
            mode: 'insensitive'
          }
        }]
      }
    }

    const [data, count] = await Promise.all([
      this.prisma.chiSo.findMany({
        where:{
          ...where,
          boPhan:{
            ngungHoatDong: false
          }
        },
        include:{
          boPhan:{
            select:{
              id: true, ma: true, ten: true
            }
          },
          _count:{
            select:{
              giaTriChiSo: true
            }
          }
        }
      }),
      this.prisma.chiSo.count({
        where:{
          ...where,
          boPhan:{
            ngungHoatDong: false
          }
        }
      })
    ])

    return{ data, count};
  }

  async findOne(chiSoId: string, userId: string) {
    const chiSo = await this.timChiSo(chiSoId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.CHI_SO_XEM, chiSo.boPhanId);

    return this.prisma.chiSo.findUnique({
      where:{
        id: chiSo.id
      },
      include:{
        boPhan:{
          select:{
            id: true, ma: true, ten: true
          }
        },
        _count:{
          select:{
            giaTriChiSo: true
          }
        }
      }
    })
  }

  async update(chiSoId: string, dto: UpdateChiSoDto, userId: string) {
    
    const chiSo = await this.timChiSo(chiSoId);
    
    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.CHI_SO_SUA, chiSo.boPhanId);

    if (dto.khoa !== undefined && dto.khoa !== chiSo.khoa) {
      const congThuc = await this.prisma.congThuc.findMany({
        where: { boPhanId: chiSo.boPhanId, capApDung: CapApDungCongThuc.NHIEM_VU },
        select: { bieuThuc: true, bieuThucToiDa: true },
      });
      const dangDuocThamChieu = congThuc.some((item) =>
        [item.bieuThuc, item.bieuThucToiDa].some((bieuThuc) =>
          bieuThuc && this.coBien(bieuThuc, chiSo.khoa),
        ),
      );
      if (dangDuocThamChieu) {
        throw new BadRequestException(
          'Không thể đổi định danh nội bộ của chỉ số đang được công thức sử dụng',
        );
      }
    }
    try{
      return await this.prisma.chiSo.update({
        where:{
          id: chiSo.id
        },
        data:{
          ...dto
        }
      })
    }catch(error: any){
      if (error.code === 'P2002'){
        throw new ConflictException('Mã khóa chỉ số đã tồn tại trong bộ phận này')
      }
      throw error;
    }
  }

  private coBien(bieuThuc: string, khoa: string) {
    const bien = new RegExp(`(^|[^A-Za-z0-9_])${khoa.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`);
    return bien.test(bieuThuc);
  }

  async remove(chiSoId: string, userId: string) {
    const chiSo = await this.timChiSo(chiSoId);

    await this.permissionService.kiemTraQuyenTrongBoPhan(userId, QUYEN.CHI_SO_XOA, chiSo.boPhanId);

    const dangDung = await this.prisma.giaTriChiSo.findFirst({
      where:{
        chiSoId: chiSo.id
      }
    })

    const congThuc = await this.prisma.congThuc.findMany({
      where: { boPhanId: chiSo.boPhanId, capApDung: CapApDungCongThuc.NHIEM_VU },
      select: { bieuThuc: true, bieuThucToiDa: true },
    });
    const dangDuocThamChieu = congThuc.some((item) =>
      [item.bieuThuc, item.bieuThucToiDa].some((bieuThuc) =>
        bieuThuc && this.coBien(bieuThuc, chiSo.khoa),
      ),
    );

    if(dangDung || dangDuocThamChieu){
      throw new BadRequestException("Không thể xóa chỉ số đang được sử dụng trong nhiệm vụ hoặc công thức");
    }

    return this.prisma.chiSo.delete({
      where:{
        id: chiSo.id
      }
    })
  }
}
