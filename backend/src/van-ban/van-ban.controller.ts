import { Controller, Get, Post, Body, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { VanBanService } from './van-ban.service.js';
import { CreateVanBanDto } from './dto/create-van-ban.dto.js';
import { UpdateVanBanDto } from './dto/update-van-ban.dto.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { QueryVanBanDto } from './dto/query-van-ban.dto.js';
import { InternalKeyGuard } from '../auth/guards/internal-key.guard.js';
import { Public } from '../permission/decorators/public.decorator.js';

@Controller('van-ban')
export class VanBanController {

  constructor(private readonly vanBanService: VanBanService) {}

  @Post()
  create(@Body() createVanBanDto: CreateVanBanDto, @CurrentUser() user: AuthUser) {
    return this.vanBanService.create(createVanBanDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryVanBanDto, @CurrentUser() user:AuthUser) {
    return this.vanBanService.findAll(query, user.id);
  }

  @Get(':vanBanId/tai-ve')
  layLinkTai(@Param('vanBanId') vanBanId: string, @CurrentUser() user: AuthUser){
    return this.vanBanService.layLinkTai(vanBanId, user.id);
  }
  
  @Get(':vanBanId')
  findOne(@Param('vanBanId') vanBanId: string, @CurrentUser() user: AuthUser) {
    return this.vanBanService.findOne(vanBanId, user.id);
  }

  @Patch(':vanBanId')
  update(@Param('vanBanId') vanBanId: string, @Body() updateVanBanDto: UpdateVanBanDto, @CurrentUser() user: AuthUser) {
    return this.vanBanService.update(vanBanId, updateVanBanDto, user.id);
  }

  @UseGuards(InternalKeyGuard)
  @Public()
  @Post('don-an')
  donAn(){
    return this.vanBanService.donVanBanAn();
  }
}