import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { PasswordlessLoginDTO } from './dto/login.dto.js';
import { Public } from '../permission/decorators/public.decorator.js';
import { InternalKeyGuard } from './guards/internal-key.guard.js';
import { CurrentUser } from './decorations/current-user.decorator.js';
import type { AuthUser } from './types/jwt-payload.type.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @UseGuards(InternalKeyGuard)
  @Post('passwordless-login')
  async passwordlessLogin(@Body() dto: PasswordlessLoginDTO) {
    return await this.authService.loginByEmail(dto);
  }

  @Public()
  @Post('refresh')
  async refresh(@Body() dto: RefreshTokenDto) {
    return await this.authService.refresh(dto.refreshToken);
  }

  @Public()
  @Post('logout')
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken);
    return { message: 'Đăng xuất thành công.' };
  }

  @Public()
  @UseGuards(InternalKeyGuard)
  @Post('check-email')
  async checkMail(@Body('email') email: string){
    return await this.authService.checkEmail(email);
  }

  @Get('me')
  async getMe(@CurrentUser() user: AuthUser){
    return await this.authService.getMe(user.id);
  }
}
