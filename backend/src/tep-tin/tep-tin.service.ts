import { BadRequestException, Injectable, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Loai_Thu_Muc_Luu_Tru, LoaiThuMucLuuTru, MIME_CHO_PHEP } from './constant/tep-tin.constans.js';
import { StorageService } from '../storage/storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { randomUUID } from 'crypto';
import { extname } from 'path';


@Injectable()
export class TepTinService {

  private maxBytes: number;

  constructor(
    private readonly config: ConfigService,
    private readonly storage: StorageService,
    private readonly prisma: PrismaService
  ){
    this.maxBytes = Number(this.config.getOrThrow('STORAGE_MAX_BYTES'));
  }
    
  kiemTraFile(file: Express.Multer.File) {
    if(!file){
      throw new BadRequestException('Vui lòng chọn tệp tin')
    }
    
    if(file.size > this.maxBytes ){
      throw new PayloadTooLargeException('Dung lượng tệp tin không quá 15mb');
    }

    if(!MIME_CHO_PHEP.includes(file.mimetype)){
      throw new BadRequestException(`Vui lòng chọn tệp tin có loại được hỗ trợ`);
    }

    const dauTep = file.buffer.subarray(0, 5).toString();
    if (file.mimetype === 'application/pdf' && dauTep !== '%PDF-'){
      throw new BadRequestException("Tệp tin không phải là file PDF")
    }

    return file;
  }

  async kiemTraThuMuc(loaiThuMuc: string, loaiVanBan: string){
    if(!Loai_Thu_Muc_Luu_Tru.includes(loaiThuMuc)){
      throw new BadRequestException('Vui lòng chọn loại thư mục');
    }

    const KHOA_VAN_BAN = 'VAN_BAN';

    if(loaiThuMuc === KHOA_VAN_BAN ){
      if(!loaiVanBan){
        throw new BadRequestException('Vui lòng chọn loại văn bản');
      }
      
      // if(!loaiVanBan.match(LoaiVanBanRegex)){
      //   throw new BadRequestException('Vui lòng chọn loại văn bản hợp lệ');
      // }

      const loaiVB = await this.prisma.loaiVanBan.findUnique({
        where: {
          ma: loaiVanBan
        }
      })

      if(!loaiVB){
        throw new NotFoundException('Không tìm thấy loại văn bản này');
      }

      if(!loaiVB.dangDung){
        throw new BadRequestException('Loại văn bản này không còn được sử dụng');
      }

      return loaiVB;
    }
  }

  async create(file: Express.Multer.File, userId: string, loaiThuMuc: string, loaiVanBan?: string){
    // check file
    this.kiemTraFile(file);

    const loaiVB = await this.kiemTraThuMuc(loaiThuMuc, loaiVanBan ?? '')

    let keyFile: string;
    const tenThuMuc: string = LoaiThuMucLuuTru[loaiThuMuc as keyof typeof LoaiThuMucLuuTru];
    const KHOA_VAN_BAN = 'VAN_BAN';

    const phan: string[] = [tenThuMuc];  

    if(loaiThuMuc === KHOA_VAN_BAN && loaiVB){
      phan.push(loaiVB.ten)
    } 
    
    phan.push(String(new Date().getFullYear()))
    
    keyFile = `${phan.join('/')}/${randomUUID()}${extname(file.originalname).toLowerCase()}`;

    // luu ten goc
    const tenGoc = Buffer.from(file.originalname, 'latin1').toString('utf-8');

    //upload len b2
    await this.storage.upload(keyFile, file.buffer, file.mimetype)

    try{
      return await this.prisma.tepTin.create({
        data:{
          tenGoc,
          mimeType: file.mimetype,
          kichThuoc: file.size,
          khoaLuuTru: keyFile,
          nhaCungCap: 'Cloudflare R2',
          nguoiTaiLenId: userId
        }
      })
    }catch(e){
      await this.storage.xoa(keyFile)
      throw e; 
    }
  }

  async donTepMoCoi(){

    // Điều kiện: mồ côi hơn 24 tiếng

    const dsTepMoCoi = await this.prisma.tepTin.findMany({
      where:{
        vanBan: {
          none: {}
        },
        minhChung: {
          none: {}
        },
        taiLenLuc: {
          lt: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      }
    })

    let don = 0;
    for (const mc of dsTepMoCoi){        
      try{
        const ketQua = await this.prisma.tepTin.deleteMany({
          where:{
            id: mc.id,
            vanBan: { 
              none: {} 
            }, 
            minhChung: { 
              none: {} 
            }
          }
        });

        if (ketQua.count === 0){
          continue;
        }
        
        await this.storage.xoa(mc.khoaLuuTru);
        don++;
        
      }catch(e){
        console.error("Không dọn được", mc.khoaLuuTru, e);
      }
    }

    return {don};
  }

}
