import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ChiSoService } from './chi-so.service.js';
import { CreateChiSoDto } from './dto/create-chi-so.dto.js';
import { UpdateChiSoDto } from './dto/update-chi-so.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryChiSoDto } from './dto/query-chi-so.dto.js';

@Controller('chi-so')
export class ChiSoController {
  constructor(private readonly chiSoService: ChiSoService) {}

  @Post()
  create(@Body() createChiSoDto: CreateChiSoDto, @CurrentUser() user: AuthUser) {
    return this.chiSoService.create(createChiSoDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryChiSoDto, @CurrentUser() user: AuthUser) {
    return this.chiSoService.findAll(query, user.id);
  }

  @Get(':chiSoId')
  findOne(@Param('chiSoId') chiSoId: string, @CurrentUser() user: AuthUser) {
    return this.chiSoService.findOne(chiSoId, user.id);
  }

  @Patch(':chiSoId')
  update(@Param('chiSoId') chiSoId: string, @Body() updateChiSoDto: UpdateChiSoDto, @CurrentUser() user: AuthUser) {
    return this.chiSoService.update(chiSoId, updateChiSoDto, user.id);
  }

  @Delete(':chiSoId')
  remove(@Param('chiSoId') chiSoId: string, @CurrentUser() user: AuthUser) {
    return this.chiSoService.remove(chiSoId, user.id);
  }
}
