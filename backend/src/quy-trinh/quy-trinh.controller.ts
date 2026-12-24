import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { QuyTrinhService } from './quy-trinh.service.js';
import { UpdateQuyTrinhDto } from './dto/quy-trinh/update-quy-trinh.dto.js';
import { CreateBuocQuyTrinhDto } from './dto/buoc-quy-trinh/create-buoc-quy-trinh.dto.js';
import { UpdateBuocQuyTrinhDto } from './dto/buoc-quy-trinh/update-buoc-quy-trinh.dto.js';
import { ChuyenBuocDto } from './dto/chuyen-buoc/create-chuyen-buoc.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';

@Controller('quy-trinh')
export class QuyTrinhController {
  constructor(private readonly quyTrinhService: QuyTrinhService) {}

  @Get('mau')
  layQuyTrinhMau() {
    return this.quyTrinhService.layQuyTrinhMau();
  }

  @Post('bo-phan/:boPhanId/khoi-tao')
  khoiTaoChoBoPhan(
    @Param('boPhanId') boPhanId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.khoiTaoChoBoPhan(boPhanId, user.id);
  }

  @Get()
  layQuyTrinhTheoBoPhan(
    @Query('boPhanId') boPhanId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.layQuyTrinhTheoBoPhan(boPhanId, user.id);
  }

  @Get(':quyTrinhId')
  findOne(
    @Param('quyTrinhId') quyTrinhId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.findOne(quyTrinhId, user.id);
  }

  @Patch(':quyTrinhId')
  update(
    @Param('quyTrinhId') quyTrinhId: string,
    @Body() dto: UpdateQuyTrinhDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.update(quyTrinhId, dto, user.id);
  }

  @Post(':quyTrinhId/buoc')
  themBuoc(
    @Param('quyTrinhId') quyTrinhId: string,
    @Body() dto: CreateBuocQuyTrinhDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.themBuoc(quyTrinhId, dto, user.id);
  }

  @Patch(':quyTrinhId/buoc/:buocId')
  suaBuoc(
    @Param('quyTrinhId') quyTrinhId: string,
    @Param('buocId') buocId: string,
    @Body() dto: UpdateBuocQuyTrinhDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.suaBuoc(quyTrinhId, buocId, dto, user.id);
  }

  @Delete(':quyTrinhId/buoc/:buocId')
  xoaBuoc(
    @Param('quyTrinhId') quyTrinhId: string,
    @Param('buocId') buocId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.xoaBuoc(quyTrinhId, buocId, user.id);
  }

  @Post(':quyTrinhId/chuyen-buoc')
  themChuyenBuoc(
    @Param('quyTrinhId') quyTrinhId: string,
    @Body() dto: ChuyenBuocDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.themChuyenbuoc(quyTrinhId, dto, user.id);
  }

  @Delete(':quyTrinhId/chuyen-buoc/:chuyenBuocId')
  xoaChuyenBuoc(
    @Param('quyTrinhId') quyTrinhId: string,
    @Param('chuyenBuocId') chuyenBuocId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quyTrinhService.xoaChuyenBuoc(
      quyTrinhId,
      chuyenBuocId,
      user.id,
    );
  }
}
