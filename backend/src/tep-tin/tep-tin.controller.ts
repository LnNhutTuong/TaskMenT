import { Controller, Post, UseFilters, UseInterceptors, UploadedFile, Body, UseGuards } from '@nestjs/common';
import { TepTinService } from './tep-tin.service.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { MulterExceptionFilter } from './multer-exception.filter.js';
import { CurrentUser } from '../auth/decorations/current-user.decorator.js';
import type { AuthUser } from '../auth/types/jwt-payload.type.js';
import { Public } from '../permission/decorators/public.decorator.js';
import { InternalKeyGuard } from '../auth/guards/internal-key.guard.js';

@Controller('tep-tin')
export class TepTinController {
  constructor(private readonly tepTinService: TepTinService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @UseFilters(MulterExceptionFilter)
  create(@UploadedFile() file: Express.Multer.File, @CurrentUser() user: AuthUser, @Body('loaiThuMuc') loaiThuMuc:string, @Body('loaiVanBan') loaiVanBan?: string) {
    return this.tepTinService.create(file, user.id, loaiThuMuc, loaiVanBan)
  }

  @Public()
  @Post('don-mo-coi')
  @UseGuards(InternalKeyGuard)
  donMoCoi(){
    return this.tepTinService.donTepMoCoi();
  }

  

}
