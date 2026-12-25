import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { NhiemVuService } from './nhiem-vu.service.js';
import { CreateNhiemVuDto } from './dto/create-nhiem-vu.dto.js';
import { UpdateNhiemVuDto } from './dto/update-nhiem-vu.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryNhiemVuDto } from './dto/query-nhiem-vu.dto.js';

@Controller('nhiem-vu')
export class NhiemVuController {
  constructor(private readonly nhiemVuService: NhiemVuService) {}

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
}
