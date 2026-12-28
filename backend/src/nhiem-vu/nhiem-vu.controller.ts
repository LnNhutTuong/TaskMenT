import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { NhiemVuService } from './nhiem-vu.service.js';
import { CreateNhiemVuDto } from './dto/nhiem-vu/create-nhiem-vu.dto.js';
import { UpdateNhiemVuDto } from './dto/nhiem-vu/update-nhiem-vu.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryNhiemVuDto } from './dto/nhiem-vu/query-nhiem-vu.dto.js';
import { GiaoNhiemVuDto } from './dto/giao-nhiem-vu/giao-nhiem-vu.dto.js';
import { DoiTrangThaiCaNhanDto } from './dto/ca-nhan/doi-trang-thai-ca-nhan.dto.js';
import { NhapChiSoDto } from './dto/chi-so/nhap-chi-so.dto.js';

@Controller('nhiem-vu')
export class NhiemVuController {
  constructor(private readonly nhiemVuService: NhiemVuService) {}

  // ==============
  // Nhiệm vụ
  // ==============
  @Post()
  create(@Body() createNhiemVuDto: CreateNhiemVuDto, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.create(createNhiemVuDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryNhiemVuDto, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.findAll(query, user.id);
  }

  @Get(':nhiemVuId')
  findOne(@Param('nhiemVuId') nhiemVuId: string, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.findOne(nhiemVuId, user.id);
  }

  @Patch(':nhiemVuId')
  update(@Param('nhiemVuId') nhiemVuId: string, @Body() dto: UpdateNhiemVuDto, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.update(nhiemVuId, dto, user.id);
  }

  @Delete(':nhiemVuId')
  remove(@Param('nhiemVuId') nhiemVuId: string, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.remove(nhiemVuId, user.id);
  }

    
  // ==============
  // Giao Nhiệm vụ
  // ==============
  @Post(':nhiemVuId/nguoi-thuc-hien')
  giaoNhiemVu(@Param('nhiemVuId') nhiemVuId: string, @Body() dto: GiaoNhiemVuDto, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.giaoNhiemVu(nhiemVuId, dto, user.id);
  }

  @Delete(':nhiemVuId/nguoi-thuc-hien/:nguoiDungId')
  goNguoiThucHien(@Param('nhiemVuId') nhiemVuId: string, @Param('nguoiDungId') nguoiDungId: string, @CurrentUser() user: AuthUser){
    return this.nhiemVuService.goNguoiThucHien(nhiemVuId, nguoiDungId, user.id)
  }

  @Patch(':nhiemVuId/trang-thai-ca-nhan')
  doiTrangThaiCaNhan(@Param('nhiemVuId') nhiemVuId: string, @Body() dto: DoiTrangThaiCaNhanDto, @CurrentUser() user: AuthUser){
    return this.nhiemVuService.doiTrangThaiCaNhan(nhiemVuId, dto, user.id)
  }

  @Patch(':nhiemVuId/xac-nhan-hoan-thanh')
  xacNhanHoanThanh(@Param('nhiemVuId') nhiemVuId: string, @CurrentUser() user: AuthUser){
    return this.nhiemVuService.xacNhanHoanThanh(nhiemVuId, user.id)
  }

  @Patch(':nhiemVuId/chi-so-muc-tieu')
  nhapMucTieu(@Param('nhiemVuId') nhiemVuId: string, @Body() dto: NhapChiSoDto, @CurrentUser() user: AuthUser) {
    return this.nhiemVuService.nhapMucTieu(nhiemVuId, dto, user.id);
  }

  @Patch(':nhiemVuId/nguoi-thuc-hien/:nguoiDungId/chi-so-ket-qua')
  nhapKetQua(@Param('nhiemVuId') nhiemVuId: string, @Param('nguoiDungId') nguoiDungId: string, @Body() dto: NhapChiSoDto, @CurrentUser() user: AuthUser){
    return this.nhiemVuService.nhapKetQua(nhiemVuId, nguoiDungId, dto, user.id)
  }
  
}
