import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { KetQuaChinhService } from './ket-qua-chinh.service.js';
import { CreateKetQuaChinhDto } from './dto/create-ket-qua-chinh.dto.js';
import { UpdateKetQuaChinhDto } from './dto/update-ket-qua-chinh.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { CapNhatTienDoDto } from './dto/cap-nhat-tien-do.dto.js';

@Controller('ket-qua-chinh')
export class KetQuaChinhController {
  constructor(private readonly ketQuaChinhService: KetQuaChinhService) {}

  @Post()
  create(@Body() createKetQuaChinhDto: CreateKetQuaChinhDto, @CurrentUser() user: AuthUser) {
    return this.ketQuaChinhService.create(createKetQuaChinhDto, user.id);
  }

  @Get()
  findAllByMucTieu(@Query('mucTieuId') mucTieuId: string, @CurrentUser() user:AuthUser ) {
    return this.ketQuaChinhService.findAllByMucTieu(mucTieuId, user.id);
  }

  @Get(':ketQuaChinhId')
  findOne(@Param('ketQuaChinhId') ketQuaChinhId: string, @CurrentUser() user:AuthUser) {
    return this.ketQuaChinhService.findOne(ketQuaChinhId, user.id);
  }

  @Patch(':ketQuaChinhId')
  update(@Param('ketQuaChinhId') ketQuaChinhId: string, @Body() updateKetQuaChinhDto: UpdateKetQuaChinhDto, @CurrentUser() user: AuthUser) {
    return this.ketQuaChinhService.update(ketQuaChinhId, updateKetQuaChinhDto, user.id);
  }

  @Delete(':ketQuaChinhId')
  remove(@Param('ketQuaChinhId') ketQuaChinhId: string, @CurrentUser() user:AuthUser) {
    return this.ketQuaChinhService.remove(ketQuaChinhId, user.id);
  }

  @Patch(':ketQuaChinhId/tien-do')
  capNhatTienDo(@Param('ketQuaChinhId') ketQuaChinhId: string, @Body() updateTienDoDto: CapNhatTienDoDto, @CurrentUser() user: AuthUser) {
    return this.ketQuaChinhService.capNhatTienDo(ketQuaChinhId, updateTienDoDto, user.id);
  }
}
