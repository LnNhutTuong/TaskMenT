import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateLoaiVanBanDto } from './dto/create-loai-van-ban.dto.js';
import { UpdateLoaiVanBanDto } from './dto/update-loai-van-ban.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

@Injectable()
export class LoaiVanBanService {

  constructor(
    private readonly prismaService: PrismaService
  ){}

  async create(createLoaiVanBanDto: CreateLoaiVanBanDto) {
    const ma = createLoaiVanBanDto.ma.trim().toUpperCase()

    //Lấy số lớn nhất trong trường thứ tự
    const { _max } = await this.prismaService.loaiVanBan.aggregate({
       _max: { thuTu: true } 
      }
    )
    
    try{
        return await this.prismaService.loaiVanBan.create({
          data:{
            ma: ma,
            ten: createLoaiVanBanDto.ten,
            moTa: createLoaiVanBanDto.moTa,
            thuTu: createLoaiVanBanDto.thuTu ?? (_max.thuTu ?? 0) + 1
          }
        }
      )
    }catch(e){
      if(e instanceof PrismaClientKnownRequestError){
        if(e.code === 'P2002'){
          throw new ConflictException('Mã này đã tồn tại');
        }
      }
      throw e;
    }
    
  }

  //ban đầu chỉ lấy mấy thằng đang dùng
  findAll(baoGomKhongDung = false) {
    return this.prismaService.loaiVanBan.findMany({
      where:
        baoGomKhongDung ? {} : {dangDung: true},
        orderBy: [{ thuTu: 'asc' }, { ma: 'asc' }],
    })
  }

  async findOne(loaiVanBanId: string) {
    const loaiVanBan = await this.prismaService.loaiVanBan.findUnique({
      where:{
        id: loaiVanBanId
      }
    })

    if(!loaiVanBan){
      throw new NotFoundException('Không tìm thấy loại văn bản này');
    }

    return loaiVanBan;

  }

  //bao gồm dangDung
  async update(loaiVanBanId: string, updateLoaiVanBanDto: UpdateLoaiVanBanDto) {
      const loaiVanBan = await this.findOne(loaiVanBanId);

      return this.prismaService.loaiVanBan.update({
        where:{
          id: loaiVanBanId
        },
        data: updateLoaiVanBanDto
      })
  }

  async remove(loaiVanBanId: string) {
    const loaiVanBan = await this.findOne(loaiVanBanId);

    const soVbDung = await this.prismaService.vanBan.count({
      where:{
        loaiVanBanId: loaiVanBan.id
      }
    })

    if(soVbDung > 0){
      throw new ConflictException('Loại văn bản này đang có văn bản sử dụng, hãy tắt thay vì xóa');
    }

    return this.prismaService.loaiVanBan.delete({
      where:{
        id: loaiVanBan.id
      }
    })
  }

}
