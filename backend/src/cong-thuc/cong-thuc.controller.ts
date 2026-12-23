import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { CongThucService } from './cong-thuc.service.js';
import { CreateCongThucDto } from './dto/create-cong-thuc.dto.js';
import { UpdateCongThucDto } from './dto/update-cong-thuc.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryCongThucDto } from './dto/query-cong-thuc.dto.js';

@Controller('cong-thuc')
export class CongThucController {
  constructor(private readonly congThucService: CongThucService) {}

  @Post()
  create(@Body() createCongThucDto: CreateCongThucDto, @CurrentUser() user: AuthUser) {
    return this.congThucService.create(createCongThucDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryCongThucDto, @CurrentUser() user: AuthUser) {
    return this.congThucService.findAll(query, user.id);
  }

  @Get(':congThucId')
  findOne(@Param('congThucId') congThucId: string, @CurrentUser() user: AuthUser) {
    return this.congThucService.findOne(congThucId, user.id);
  }

  @Patch(':congThucId')
  update(@Param('congThucId') congThucId: string, @Body() updateCongThucDto: UpdateCongThucDto, @CurrentUser() user: AuthUser) {
    return this.congThucService.update(congThucId, updateCongThucDto, user.id);
  }

  @Delete(':congThucId')
  remove(@Param('congThucId') congThucId: string, @CurrentUser() user: AuthUser) {
    return this.congThucService.remove(congThucId, user.id);
  }
}
