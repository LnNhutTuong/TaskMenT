import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { LoaiVanBanService } from './loai-van-ban.service.js';
import { CreateLoaiVanBanDto } from './dto/create-loai-van-ban.dto.js';
import { UpdateLoaiVanBanDto } from './dto/update-loai-van-ban.dto.js';
import { QuyenHeThongGuard } from '../permission/guards/permission-he-thong.guard.js';
import { RequirePermission } from '../permission/decorators/permission.decoration.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

@Controller('loai-van-ban')
export class LoaiVanBanController {
  constructor(private readonly loaiVanBanService: LoaiVanBanService) {}

  @UseGuards(QuyenHeThongGuard)
  @RequirePermission(QUYEN.LOAI_VAN_BAN_QUAN_LY)
  @Post()
  create(@Body() createLoaiVanBanDto: CreateLoaiVanBanDto) {
    return this.loaiVanBanService.create(createLoaiVanBanDto);
  }

  @Get()
  findAll(@Query('baoGomKhongDung')  d?: string) {
    return this.loaiVanBanService.findAll(d === 'true');
  }

  @Get(':loaiVanBanId')
  findOne(@Param('loaiVanBanId') loaiVanBanId: string) {
    return this.loaiVanBanService.findOne(loaiVanBanId);
  }

  @UseGuards(QuyenHeThongGuard)
  @RequirePermission(QUYEN.LOAI_VAN_BAN_QUAN_LY)
  @Patch(':loaiVanBanId')
  update(@Param('loaiVanBanId') loaiVanBanId: string, @Body() updateLoaiVanBanDto: UpdateLoaiVanBanDto) {
    return this.loaiVanBanService.update(loaiVanBanId, updateLoaiVanBanDto);
  }

  @UseGuards(QuyenHeThongGuard)
  @RequirePermission(QUYEN.LOAI_VAN_BAN_QUAN_LY)
  @Delete(':loaiVanBanId')
  remove(@Param('loaiVanBanId') loaiVanBanId: string) {
    return this.loaiVanBanService.remove(loaiVanBanId);
  }
}
