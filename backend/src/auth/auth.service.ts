import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {  PasswordlessLoginDTO } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload } from './types/jwt-payload.type.js';
import type { LoginResponse } from './types/jwt-payload.type.js';
import { getAllowedDomains } from '../utils/regex/email.regex.js';
import { PermissionService } from '../permission/permission.service.js';
import { ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';
import ms from 'ms';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

const SO_NGAY_PHIEN_TOI_DA = 30;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private permissionService: PermissionService,
    private configService: ConfigService,
  ) {
    const accessSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    if (Buffer.byteLength(accessSecret) < 32 || Buffer.byteLength(refreshSecret) < 32) {
      throw new Error('JWT_SECRET và JWT_REFRESH_SECRET phải có ít nhất 32 byte');
    }
    if (accessSecret === refreshSecret) {
      throw new Error('JWT_SECRET và JWT_REFRESH_SECRET phải khác nhau');
    }
  }

  async checkEmail(email: string): Promise<boolean>{
    const standardizeEmail = email?.trim().toLowerCase();
    if(!standardizeEmail) {
      throw new UnauthorizedException('Email không được để trống');
    }
    const domain = standardizeEmail.split('@').pop();

    if (!domain || !getAllowedDomains().includes(domain)) {
      const nguoiDung = await this.prisma.nguoiDung.findUnique({
        where: { email: standardizeEmail, deletedAt: null },
      });
      return !!nguoiDung;
    }

    return true;
  }

  async loginByEmail(dto: PasswordlessLoginDTO ): Promise<LoginResponse> {

    const email = dto.email.trim().toLowerCase();

    let nguoiDung = await this.prisma.nguoiDung.findUnique({
      where: { email },
      include: {
        vaiTroHeThong: { include: { vaiTro: true } },
        thanhVienBoPhan: {
          include: {
            vaiTro: { select: { ten: true } },
            boPhan: { select: { id: true, ten: true } },
          },
        },
      },
    });

    if(nguoiDung?.deletedAt){
      throw new ForbiddenException('Tài khoản của bạn đã bị xóa, vui lòng liên hệ quản trị viên để được hỗ trợ')
    }

    if (!nguoiDung) {
  
      nguoiDung = await this.prisma.nguoiDung.create({
        data: {
          email,
          ten: email.split('@')[0],
        },
        include: {
          vaiTroHeThong: { include: { vaiTro: true } },
          thanhVienBoPhan: {
            include: {
              vaiTro: { select: { ten: true } },
              boPhan: { select: { id: true, ten: true } },
            },
          },
        },
      });
    }

    const payload: JwtPayload = {
      sub: nguoiDung.id,
      email: nguoiDung.email,
      ten: nguoiDung.ten,
    };

    const now = new Date();
    const idPhien = randomUUID();
    const hetHanTuyetDoiLuc = new Date(now.getTime() + SO_NGAY_PHIEN_TOI_DA * 24 * 60 * 60 * 1000);
    const hetHanLuc = this.tinhHanRefresh(now, hetHanTuyetDoiLuc);
    const { accessToken, refreshToken, refreshTokenHash } = this.capToken(payload, idPhien);

    await this.prisma.phienDangNhap.create({
      data: {
        id: idPhien,
        nguoiDungId: nguoiDung.id,
        refreshTokenHash,
        dungGanNhatLuc: now,
        hetHanLuc,
        hetHanToiDaLuc: hetHanTuyetDoiLuc,
      },
    });

    return {
      accessToken,
      refreshToken,
      nguoiDung: {
        email: nguoiDung.email,
        ten: nguoiDung.ten,
        vaiTro: {
          heThong: nguoiDung.vaiTroHeThong.map((ur) => ur.vaiTro.ten),
          boPhan: nguoiDung.thanhVienBoPhan.map((m) => ({
            idBoPhan: m.boPhan.id,
            tenBoPhan: m.boPhan.ten,
            vaiTro: m.vaiTro.ten,
          })),
        },
      },
    };
  }

  async refresh(refreshToken: string): Promise<Pick<LoginResponse, 'accessToken' | 'refreshToken'>> {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.refreshSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }

    if (payload.loaiToken !== 'refresh' || !payload.sid || !payload.jti) {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }
    const idPhien = payload.sid;
    const jti = payload.jti;

    const now = new Date();
    const ketQua = await this.prisma.$transaction(async (tx) => {
      const phien = await tx.phienDangNhap.findUnique({ where: { id: idPhien } });
      if (!phien || phien.thuHoiLuc) return null;

      const hashHienTai = this.hashTokenId(jti);
      if (!this.hashKhop(phien.refreshTokenHash, hashHienTai)) {
        await tx.phienDangNhap.updateMany({
          where: { id: phien.id, thuHoiLuc: null },
          data: { thuHoiLuc: now },
        });
        return null;
      }

      const nguoiDung = await tx.nguoiDung.findFirst({
        where: { id: phien.nguoiDungId, deletedAt: null },
        select: { id: true, email: true, ten: true },
      });
      if (!nguoiDung || phien.hetHanLuc <= now || phien.hetHanToiDaLuc <= now) {
        await tx.phienDangNhap.updateMany({
          where: { id: phien.id, thuHoiLuc: null },
          data: { thuHoiLuc: now },
        });
        return null;
      }

      const payloadMoi: JwtPayload = { sub: nguoiDung.id, email: nguoiDung.email, ten: nguoiDung.ten };
      const tokenMoi = this.capToken(payloadMoi, phien.id);
      const hetHanLuc = this.tinhHanRefresh(now, phien.hetHanToiDaLuc);
      const capNhat = await tx.phienDangNhap.updateMany({
        where: {
          id: phien.id,
          refreshTokenHash: phien.refreshTokenHash,
          thuHoiLuc: null,
          hetHanLuc: { gt: now },
          hetHanToiDaLuc: { gt: now },
        },
        data: {
          refreshTokenHash: tokenMoi.refreshTokenHash,
          dungGanNhatLuc: now,
          hetHanLuc,
        },
      });

      if (capNhat.count !== 1) {
        await tx.phienDangNhap.updateMany({
          where: { id: phien.id, thuHoiLuc: null },
          data: { thuHoiLuc: now },
        });
        return null;
      }

      return { accessToken: tokenMoi.accessToken, refreshToken: tokenMoi.refreshToken };
    });

    if (!ketQua) throw new UnauthorizedException('Refresh token đã hết hạn hoặc không còn hiệu lực');
    return ketQua;
  }

  async logout(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.refreshSecret,
        ignoreExpiration: true,
        algorithms: ['HS256'],
      });
    } catch {
      return;
    }

    if (payload.loaiToken !== 'refresh' || !payload.sid) return;

    await this.prisma.phienDangNhap.updateMany({
      where: { id: payload.sid, thuHoiLuc: null },
      data: { thuHoiLuc: new Date() },
    });
  }

  private capToken(payload: JwtPayload, idPhien: string) {
    const thoiHanRefresh = this.configService.get<StringValue>('JWT_REFRESH_TOKEN_EXPIRES_IN') || '7d';
    const jti = randomUUID();
    return {
      accessToken: this.jwtService.sign({ ...payload, loaiToken: 'access' }),
      refreshToken: this.jwtService.sign(
        { ...payload, sid: idPhien, jti, loaiToken: 'refresh' },
        { secret: this.refreshSecret, expiresIn: thoiHanRefresh, algorithm: 'HS256' },
      ),
      refreshTokenHash: this.hashTokenId(jti),
    };
  }

  private tinhHanRefresh(now: Date, hetHanTuyetDoiLuc: Date) {
    const thoiHanCauHinh = this.configService.get<StringValue>('JWT_REFRESH_TOKEN_EXPIRES_IN') || '7d';
    const thoiHanMs = ms(thoiHanCauHinh);
    if (thoiHanMs === undefined || thoiHanMs <= 0) {
      throw new Error('JWT_REFRESH_TOKEN_EXPIRES_IN không hợp lệ');
    }
    return new Date(Math.min(now.getTime() + thoiHanMs, hetHanTuyetDoiLuc.getTime()));
  }

  private hashTokenId(jti: string) {
    return createHash('sha256').update(jti).digest('hex');
  }

  private hashKhop(hash1: string, hash2: string) {
    const buffer1 = Buffer.from(hash1, 'hex');
    const buffer2 = Buffer.from(hash2, 'hex');
    return buffer1.length === buffer2.length && timingSafeEqual(buffer1, buffer2);
  }

  private get refreshSecret() {
    return this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  async getMe(nguoiDungId: string) {
    const nguoiDung = await this.prisma.nguoiDung.findUnique({
      where: {
        id: nguoiDungId, deletedAt: null
      },
    });

    if (!nguoiDung) {
      throw new UnauthorizedException('Không tìm thấy người dùng');
    }

    const isAdmin = await this.permissionService.laAdmin(nguoiDung.id);

    const thanhVienBoPhan = await this.prisma.thanhVienBoPhan.findMany({
      where:{
        nguoiDungId: nguoiDung.id, ngayKetThuc: null,
        boPhan:{
          ngungHoatDong: false
        }
      },
      include: { 
        boPhan: true, 
        vaiTro: { 
          include: { 
            quyenHan: { 
              include: { 
                quyenHan: true 
              }
            } 
          }
        }
      }
    })

    const quyen = thanhVienBoPhan.flatMap((tv) => tv.vaiTro.quyenHan.map((qh) => qh.quyenHan.ma).sort())

    return {
      id: nguoiDung.id,
      email: nguoiDung.email,
      ten: nguoiDung.ten,
      anhDaiDien: nguoiDung.anhDaiDien,
      laAdmin: !!isAdmin,
      boPhan: thanhVienBoPhan.map((tv) => ({
        idBoPhan: tv.boPhanId,
        tenBoPhan: tv.boPhan.ten,
        vaiTro: { 
          ma: tv.vaiTro.ma,
          ten: tv.vaiTro.ten
        },
        capBac: tv.vaiTro.capBac,
        quyen: quyen,
      }))   ,
    }
  }



}
