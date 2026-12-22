import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { MucTieuService } from './muc-tieu.service.js';
import { CreateMucTieuDto } from './dto/create-muc-tieu.dto.js';
import { UpdateMucTieuDto } from './dto/update-muc-tieu.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryMucTieuDto } from './dto/query-muc-tieu.dto.js';

@Controller('muc-tieu')
export class MucTieuController {
  constructor(private readonly mucTieuService: MucTieuService) {}

  @Post() 
  create(@Body() createMucTieuDto: CreateMucTieuDto, @CurrentUser() user: AuthUser ) {
    return this.mucTieuService.create(createMucTieuDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryMucTieuDto, @CurrentUser() user: AuthUser) {
    return this.mucTieuService.findAll(query, user.id);
  }

  @Get(':mucTieuId')
  findOne(@Param('mucTieuId') mucTieuId: string, @CurrentUser() user: AuthUser) {
    return this.mucTieuService.findOne(mucTieuId, user.id);
  }

  @Patch(':mucTieuId')
  update(@Param('mucTieuId') mucTieuId: string, @Body() updateMucTieuDto: UpdateMucTieuDto, @CurrentUser() user: AuthUser) {
    return this.mucTieuService.update(mucTieuId, updateMucTieuDto, user.id);
  }

  @Delete(':mucTieuId')
  remove(@Param('mucTieuId') mucTieuId: string, @CurrentUser() user: AuthUser) {
    return this.mucTieuService.remove(mucTieuId, user.id);
  }
}
