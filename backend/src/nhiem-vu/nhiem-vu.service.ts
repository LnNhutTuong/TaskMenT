import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateNhiemVuDto } from './dto/nhiem-vu/create-nhiem-vu.dto.js';
import { UpdateNhiemVuDto } from './dto/nhiem-vu/update-nhiem-vu.dto.js';
import { PermissionService } from '../permission/permission.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MaQuyen, QUYEN } from '../permission/constants/quyen-han.constants.js';
import { CapApDungCongThuc, CapBac, NhomChiSo, TrangThaiVanBan } from '../generated/prisma/enums.js';
import { NotFound } from '@aws-sdk/client-s3';
import { saoChepQuyTrinhMauChoBoPhan } from '../quy-trinh/utils/sao-chep-quy-trinh-mau.util.js';
import { sinhMaNhiemVu } from './utils/sinh-ma-nhiem-vu.js';
import { QueryNhiemVuDto } from './dto/nhiem-vu/query-nhiem-vu.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { GiaoNhiemVuDto } from './dto/giao-nhiem-vu/giao-nhiem-vu.dto.js';
import { kiemTraHuongGiao } from './utils/kiem-tra-huong-giao.js';
import { DoiTrangThaiCaNhanDto } from './dto/ca-nhan/doi-trang-thai-ca-nhan.dto.js';
import { BoTinhCongThucService } from '../cong-thuc/bo-tinh-cong-thuc.service.js';
import { GiaTriChiSoItemDto, NhapChiSoDto } from './dto/chi-so/nhap-chi-so.dto.js';
import { LienKetQuaChinhDto } from './dto/lien-ket/lien-ket-qua-chinh.dto.js';
import { LienKetVanBanDto } from './dto/lien-ket/lien-ket-van-ban.dto.js';

@Injectable()
export class NhiemVuService {

  constructor(
    private readonly prisma: PrismaService,
    private readonly permission: PermissionService,
    private readonly boTinhCongThuc: BoTinhCongThucService 
  ){}
  
  // ==============
  // Nhiệm vụ
  // ==============
  async create(dto: CreateNhiemVuDto, userId: string) {
    const boPhan = await this.prisma.boPhan.findUnique({
      where: {
        id: dto.boPhanQuanLyId,
        ngungHoatDong: false,
      },
    });

    if (!boPhan) {
      throw new NotFoundException("Không tìm thấy bộ phận này");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(
      userId,
      QUYEN.NHIEM_VU_TAO,
      boPhan.id,
    );

    let deTaiId: string | null = null;

    // Kiểm tra nhiệm vụ cha
    if (dto.nhiemVuChaId) {
      const nvCha = await this.prisma.nhiemVu.findUnique({
        where: {
          id: dto.nhiemVuChaId,
          deletedAt: null,
          boPhanQuanLyId: boPhan.id,
          nhiemVuChaId: null,
        },
        include: {
          buocQuyTrinh: true,
        },
      });

      if (!nvCha) {
        throw new BadRequestException(
          "Nhiệm vụ này không thể có nhiệm vụ con",
        );
      }

      if (nvCha.buocQuyTrinh?.laBuocCuoi) {
        throw new BadRequestException(
          "Nhiệm vụ đã hoàn thành, không thể thêm nhiệm vụ con",
        );
      }

      deTaiId = nvCha.deTaiId;
    }

    // Kiểm tra công thức
    if (dto.congThucId) {
      const congThuc = await this.prisma.congThuc.findUnique({
        where: {
          id: dto.congThucId,
          boPhanId: boPhan.id,
          capApDung: CapApDungCongThuc.NHIEM_VU,
        },
      });

      if (!congThuc) {
        throw new NotFoundException(
          "Không tìm thấy công thức này",
        );
      }
    }

    const nam = new Date().getFullYear();

    for (let lan = 1; lan <= 3; lan++) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          // 1. Tìm quy trình của bộ phận
          let quyTrinh = await tx.quyTrinh.findUnique({
            where: {
              boPhanId: boPhan.id,
            },
          });

          // 2. Chưa có thì sao chép quy trình mẫu
          if (!quyTrinh) {
            await saoChepQuyTrinhMauChoBoPhan(
              tx,
              boPhan.id,
            );

            quyTrinh = await tx.quyTrinh.findUnique({
              where: {
                boPhanId: boPhan.id,
              },
            });
          }

          // 3. Đảm bảo quy trình đã tồn tại
          if (!quyTrinh) {
            throw new BadRequestException(
              "Không thể khởi tạo quy trình cho bộ phận này",
            );
          }

          // 4. Tìm bước đầu tiên
          const buocQuyTrinh =
            await tx.buocQuyTrinh.findFirst({
              where: {
                quyTrinhId: quyTrinh.id,
                laBuocDau: true,
              },
            });

          if (!buocQuyTrinh) {
            throw new BadRequestException(
              "Không tìm thấy bước đầu tiên trong quy trình để hoàn tất việc thêm nhiệm vụ mới",
            );
          }

          // 5. Sinh mã nhiệm vụ trong transaction
          const maNv = await sinhMaNhiemVu(tx, nam);

          // 6. Tạo nhiệm vụ
          const { hanHoanThanh, ...duLieuTao } = dto;
          return await tx.nhiemVu.create({
            data: {
              ...duLieuTao,
              ...(hanHoanThanh !== undefined && {
                hanHoanThanh: new Date(hanHoanThanh),
              }),
              deTaiId,
              ma: maNv,
              nguoiTaoId: userId,
              buocQuyTrinhId: buocQuyTrinh.id,
            },
          });
        });
      } catch (error: unknown) {
        // Lỗi trùng mã nhiệm vụ
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002' &&
          error.meta?.target instanceof Array &&
          error.meta.target.includes('ma')
        ) {
          // Chưa hết lượt thì thử lại
          if (lan < 3) {
            continue;
          }

          // Hết lượt retry
          throw new ConflictException(
            "Không thể sinh mã nhiệm vụ duy nhất sau 3 lần thử",
          );
        }

        // Các lỗi khác phải được trả ra ngoài
        throw error;
      }
    }

    // Đảm bảo hàm không bao giờ kết thúc với undefined
    throw new ConflictException(
      "Không thể tạo nhiệm vụ do xung đột dữ liệu",
    );
  }

  async findAll(query: QueryNhiemVuDto, userId: string) {
    const laAdmin = await this.permission.laAdmin(userId);

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(query.limit) || 10),
    );
    const skip = (page - 1) * limit;

    const where: Prisma.NhiemVuWhereInput = {
      deletedAt: null,
      boPhanQuanLy: {
        ngungHoatDong: false,
      },
    };

    // Việc của tôi: được giao thì thấy, không phụ thuộc quyền ở bộ phận
    if (query.cuaToi === 'true') {
      where.nguoiThucHien = { some: { nguoiDungId: userId } };
    } else if (query.boPhanQuanLyId) {
      await this.permission.kiemTraQuyenTrongBoPhan(
        userId,
        QUYEN.NHIEM_VU_XEM,
        query.boPhanQuanLyId,
      );

      where.boPhanQuanLyId = query.boPhanQuanLyId;
    } else if (!laAdmin) {
      const listBoPhan = await this.permission.layBoPhanCoQuyen(
        userId,
        QUYEN.NHIEM_VU_XEM,
      );

      const dieuKienNhap = await this.layDieuKienDuocNhap(userId);

      // Thấy việc của bộ phận mình có quyền xem, việc mình được giao, hoặc việc mình cần nhập chỉ số
      where.AND = [
        {
          OR: [
            { boPhanQuanLyId: { in: listBoPhan } },
            { nguoiThucHien: { some: { nguoiDungId: userId } } },
            { nguoiThucHien: { some: { OR: dieuKienNhap } } },
          ],
        },
      ];
    }

    // Lọc nhiệm vụ con theo nhiệm vụ cha
    if (query.nhiemVuChaId) {
      where.nhiemVuChaId = query.nhiemVuChaId;
    }

    // Lọc mức ưu tiên
    if (query.mucUuTien) {
      where.mucUuTien = query.mucUuTien;
    }

    // Tìm kiếm theo mã hoặc tiêu đề
    if (query.tuKhoa?.trim()) {
      const tuKhoa = query.tuKhoa.trim();

      where.OR = [
        {
          ma: {
            contains: tuKhoa,
            mode: 'insensitive',
          },
        },
        {
          tieuDe: {
            contains: tuKhoa,
            mode: 'insensitive',
          },
        },
      ];
    }

    const [data, count] = await Promise.all([
      this.prisma.nhiemVu.findMany({
        where,
        include: {
          boPhanQuanLy: {
            select: {
              id: true,
              ten: true,
            },
          },
          buocQuyTrinh: {
            select: {
              id: true,
              ten: true,
              mau: true,
              laBuocCuoi: true,
            },
          },
          nguoiThucHien: { 
              select: { 
                nguoiDungId: true, 
                buocQuyTrinh: { 
                  select: { 
                    id: true, ten: true, mau: true, laBuocCuoi: true 
                } 
              } 
            }
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),

      this.prisma.nhiemVu.count({
        where,
      }),
    ]);

    return {
      data,
      count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    };
  }

  async findOne(nhiemVuId: string, userId: string) {
    const laAdmin = await this.permission.laAdmin(userId);
    const [boPhanXemKR, boPhanCapNhatVanBan] = laAdmin
      ? [[], []]
      : await Promise.all([
          this.permission.layBoPhanCoQuyen(userId, QUYEN.KET_QUA_CHINH_XEM),
          this.permission.layBoPhanCoQuyen(userId, QUYEN.VAN_BAN_CAP_NHAT),
        ]);

    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null,
        boPhanQuanLy: {
          ngungHoatDong: false
        }
      },
      include:{
        boPhanQuanLy:{
          select:{
            id: true, ma: true, ten: true
          }
        },
        nguoiTao:{
          select:{
            id: true, ten: true
          }
        },
        congThuc:{
          select:{
            id: true, bieuThuc: true, bieuThucToiDa: true
          }
        },
        buocQuyTrinh:{
          select:{
            id: true, ten: true, laBuocDau: true, laBuocCuoi: true
          }
        },
        nhiemVuCha:{
          select:{
            id: true, ma: true, tieuDe: true
          }
        },
        nhiemVuCon:{
          where:{
            deletedAt: null
          },
          select:{
            id: true, ma: true, tieuDe: true
          }
        },
        nguoiThucHien:{
          select:{
            nguoiDung: {
              select:{
                id: true, ten: true, email: true
              }
            },
            boPhan:{
              select:{
                id: true, ma: true, ten: true
              }
            },
            buocQuyTrinh:{
              select:{
                id: true, ten: true, mau: true, laBuocDau: true, laBuocCuoi: true
              }
            },
            nguoiGiao:{
              select:{
                id: true, ten: true
              }
            },
            ngayGiao: true,
            ngayHoanThanh: true,
            giaTriChiSo: {
              select: {
                giaTri: true,
                chiSo: { 
                  select: {
                     khoa: true, ten: true, nhom: true 
                    } 
                  }
                }
              }
            }
          },
          ketQuaChinh:{
            where: {
              ketQuaChinh: {
                mucTieu: {
                  deletedAt: null,
                  ...(!laAdmin && { boPhanId: { in: boPhanXemKR } }),
                },
              },
            },
            select:{
              ketQuaChinh: {
                select:{
                  id: true, tieuDe: true, giaTriHienTai: true, giaTriMucTieu: true, donViDo: true
                }
              }
            }
          },
          vanBan:{
            where: laAdmin ? {} : {
              vanBan: {
                OR: [
                  { trangThai: { not: TrangThaiVanBan.DA_AN } },
                  { boPhanQuanLyId: { in: boPhanCapNhatVanBan } },
                ],
              },
            },
            select:{
              vanBan: {
                select:{
                  id: true, soHieu: true, trichYeu: true, ngayBanHanh: true, trangThai: true
                }
              }
            }
          }
        }
      }
    )

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    const boPhan = await this.prisma.boPhan.findUnique({
      where:{
        id: nhiemVu.boPhanQuanLyId
      }
    })

    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận này");
    }

    const laNguoiThucHien = nhiemVu.nguoiThucHien.some(
      (n) => n.nguoiDung.id === userId,
    );

    const quyenNhap = await Promise.all(
      nhiemVu.nguoiThucHien.map((n) => this.duocPhepNhap(userId, n.nguoiDung.id, n.boPhan.id)),
    );

    // Người cần nhập chỉ số cho nhiệm vụ này thì cũng được xem
    if(!laNguoiThucHien && !quyenNhap.some(Boolean)){
      await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_XEM, boPhan.id);
    }

    // Trả kèm chỉ số của công thức vì người nhập có thể không có quyền xem chỉ số của bộ phận quản lý
    const chiSo = nhiemVu.congThuc
      ? await this.layChiSoCuaCongThuc(nhiemVu.congThuc, nhiemVu.boPhanQuanLyId)
      : [];

    return {
      ...nhiemVu,
      nguoiThucHien: nhiemVu.nguoiThucHien.map((n, i) => ({ ...n, duocNhapKetQua: quyenNhap[i] })),
      duocNhapMucTieu: quyenNhap.length > 0 && quyenNhap.every(Boolean),
      chiSo,
      ketQuaChinh: nhiemVu.ketQuaChinh.map(x => x.ketQuaChinh),
      vanBan: nhiemVu.vanBan.map(x => x.vanBan),
    };
  }

  async update(
    nhiemVuId: string,
    dto: UpdateNhiemVuDto,
    userId: string,
  ) {
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where: {
        id: nhiemVuId,
        deletedAt: null,
      },
      include: {
        buocQuyTrinh: true,
      },
    });

    if (!nhiemVu) {
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(
      userId,
      QUYEN.NHIEM_VU_SUA,
      nhiemVu.boPhanQuanLyId,
    );

    if (nhiemVu.buocQuyTrinh?.laBuocCuoi) {
      throw new BadRequestException(
        "Nhiệm vụ đã hoàn thành, không thể sửa hoặc ẩn",
      );
    }

    const doiCongThuc =
      dto.congThucId !== undefined &&
      dto.congThucId !== nhiemVu.congThucId;

    if (doiCongThuc) {
      const [daCoGiaTri, kpiChot] = await Promise.all([
        this.prisma.giaTriChiSo.findFirst({
          where: {
            nhiemVuId: nhiemVu.id,
          },
        }),
        this.prisma.kpiChot.findFirst({
          where: {
            nhiemVuId: nhiemVu.id,
          },
        }),
      ]);

      if (daCoGiaTri || kpiChot) {
        throw new BadRequestException(
          "Nhiệm vụ đã có số liệu KPI, không thể đổi công thức",
        );
      }

      if (dto.congThucId !== null) {
        const congThuc = await this.prisma.congThuc.findUnique({
          where: {
            id: dto.congThucId,
          },
        });

        if (!congThuc) {
          throw new NotFoundException("Không tìm thấy công thức này");
        }

        if (congThuc.boPhanId !== nhiemVu.boPhanQuanLyId) {
          throw new BadRequestException(
            "Công thức không thuộc bộ phận quản lý nhiệm vụ",
          );
        }

        if (
          congThuc.capApDung !== CapApDungCongThuc.NHIEM_VU
        ) {
          throw new BadRequestException(
            "Nhiệm vụ không phù hợp với cấp áp dụng công thức",
          );
        }
      }
    }

    const { hanHoanThanh, ...duLieuCapNhat } = dto;

    return this.prisma.nhiemVu.update({
      where: {
        id: nhiemVu.id,
      },
      data: {
        ...duLieuCapNhat,
        hanHoanThanh:
          hanHoanThanh === undefined
            ? undefined
            : hanHoanThanh === null
              ? null
              : new Date(hanHoanThanh),
      },
    });
  }

  async remove(nhiemVuId: string, userId: string) {
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where: {
        id: nhiemVuId,
        deletedAt: null
      },
      include:{
        nhiemVuCha:{
          include:{
            buocQuyTrinh: true
          }
        }
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_XOA, nhiemVu.boPhanQuanLyId);

    if(nhiemVu.nhiemVuCha?.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException("Nhiệm vụ cha đã hoàn thành, không thể xóa nhiệm vụ con");
    }

    const kpiChot = await this.prisma.kpiChot.findFirst({
      where:{
        nhiemVuId: nhiemVu.id
      }
    })

    if (kpiChot) {
      throw new BadRequestException("Nhiệm vụ đã chốt KPI, không thể xóa");
    }

    const subTask = await this.prisma.nhiemVu.findFirst({
      where:{
        nhiemVuChaId: nhiemVu.id,
        deletedAt: null
      }
    })

    if(subTask){
      throw new BadRequestException("Nhiệm vụ này có các nhiệm vụ con, vui lòng xóa nhiệm vụ con trước");
    }

    return this.prisma.nhiemVu.update({
      where:{
        id: nhiemVu.id
      },
      data:{
        deletedAt: new Date()
      }
    })
  }

  // ==============
  // Giao nhiệm vụ
  // ==============
  async giaoNhiemVu(nhiemVuId: string, dto: GiaoNhiemVuDto, userId: string) {
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null
      },
      include:{
        boPhanQuanLy: true,
        buocQuyTrinh: true
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    if(nhiemVu.coHieuLuc === false){
      throw new BadRequestException("Nhiệm vụ này chưa có hiệu lực, không thể giao");
    }

    if(nhiemVu.boPhanQuanLy.ngungHoatDong === true){
      throw new BadRequestException("Bộ này quản lý nhiệm vụ đã ngưng hoạt động, không thể giao");
    }
    
    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_GIAO, nhiemVu.boPhanQuanLyId);

    if(nhiemVu.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException("Nhiệm vụ đã hoàn thành, không thể giao thêm người");
    }

    if(dto.boPhanId){
      const boPhan = await this.prisma.boPhan.findUnique({
        where:{
          id: dto.boPhanId,
          ngungHoatDong: false
        }
      })

      if(!boPhan){
        throw new NotFoundException("Không tìm thấy bộ phận");
      }

    }

    const check = await kiemTraHuongGiao(nhiemVu.boPhanQuanLyId, dto.boPhanId, this.prisma);

    if(!check){
      throw new BadRequestException("Chỉ được giao nội bộ hoặc giao xuống bộ phận trực thuộc; không thể giao lên hoặc giao ngang");
    }

    const thanhVienBoPhan = await this.prisma.thanhVienBoPhan.findFirst({
      where:{
        nguoiDungId: dto.nguoiDungId,
        boPhanId: dto.boPhanId,
        nguoiDung: {
          deletedAt: null
        },
        OR:[
          {ngayKetThuc: null}, 
          {ngayKetThuc: {gte: new Date()}}
        ]
      }
    })

    if(!thanhVienBoPhan){
      throw new BadRequestException("Người dùng này không phải là thành viên còn hiệu lực của bộ phận này");
    }

    const daGiao = await this.prisma.nhiemVuNguoiThucHien.findUnique({ 
      where: { 
        nhiemVuId_nguoiDungId: { nhiemVuId, nguoiDungId: dto.nguoiDungId } } });
    if (daGiao){
      throw new ConflictException('Người này đã được giao nhiệm vụ này');
    }

    const buocDauQuyTrinh = await this.prisma.buocQuyTrinh.findFirst({
      where:{
        quyTrinh:{
          boPhanId: nhiemVu.boPhanQuanLyId
        },
        laBuocDau: true
      }
    })

    if(!buocDauQuyTrinh){
      throw new NotFoundException("Không tìm thấy bước đầu trong quy trình");
    }

    const mucTieu = await this.prisma.giaTriChiSo.findMany({
      where: { 
        nhiemVuId, 
        chiSo: { nhom: NhomChiSo.MUC_TIEU } }, 
        distinct: ['chiSoId'],
    })
    
    return await this.prisma.$transaction(async (tx) => {
      const moi = await tx.nhiemVuNguoiThucHien.create({
        data:{
          nhiemVuId,
          nguoiDungId: dto.nguoiDungId,
          boPhanId: dto.boPhanId,
          buocQuyTrinhId: buocDauQuyTrinh.id,
          nguoiGiaoId: userId
        }
      });

      await tx.giaTriChiSo.createMany({
        data: mucTieu.map((m) => ({
           nhiemVuId, nguoiDungId: moi.nguoiDungId, chiSoId: m.chiSoId, giaTri: m.giaTri
          })) 
        });


      return moi;
    })
  
  }

  async goNguoiThucHien(nhiemVuId: string, nguoiDungId: string, userId: string){
    const nhiemVu= await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null
      },
      include: {
        buocQuyTrinh: true
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_GIAO, nhiemVu.boPhanQuanLyId);

    if(nhiemVu.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException("Nhiệm vụ đã hoàn thành, không thể gỡ người thực hiện");
    }

    const nhiemVuNguoiThucHien = await this.prisma.nhiemVuNguoiThucHien.findUnique({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId}
      }
    })

    if(!nhiemVuNguoiThucHien){
      throw new NotFoundException("Người này chưa được giao nhiệm vụ");
    }

    const kpiChot = await this.prisma.kpiChot.findUnique({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId}
      }
    })

    if(kpiChot){
      throw new BadRequestException("Người thực hiện đã chốt KPI, không thể gỡ");
    }

    return this.prisma.nhiemVuNguoiThucHien.delete({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId}
      }
    })
  }

  private async kiemTraChuyenBuocHopLe(quyTrinhId: string, tuBuocId: string | null, denBuocId: string){
    const denBuoc = await this.prisma.buocQuyTrinh.findFirst({
      where:{
        id: denBuocId,
        quyTrinhId
      }
    })

    if(!denBuoc){
      throw new NotFoundException("Bước quy trình này không thuộc bộ phận quản lý nhiệm vụ")
    }

    if(tuBuocId === denBuocId ){
      throw new BadRequestException("Phải là hai bước khác nhau");
    }

    if(tuBuocId !== null){
      const tuBuoc = await this.prisma.chuyenBuoc.findFirst({
        where:{
          quyTrinhId,
          tuBuocId,
          denBuocId
        }
      })

      if(!tuBuoc){
        throw new BadRequestException("Không thể chuyển bước trực tiếp sang bước này theo quy trình");
      }
    }

    return denBuoc
  }

  async doiTrangThaiCaNhan(nhiemVuId: string, dto: DoiTrangThaiCaNhanDto, userId: string){
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null,
        boPhanQuanLy:{
          ngungHoatDong: false
        }
      },
      include:{
        buocQuyTrinh: true
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    if(nhiemVu.coHieuLuc !== true){
      throw new BadRequestException("Nhiệm vụ hiện chưa có hiệu lực");
    }

    const nhiemVuNguoiThucHien = await this.prisma.nhiemVuNguoiThucHien.findUnique({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId: userId}
      }
    })

    if(!nhiemVuNguoiThucHien){
      throw new ForbiddenException("Bạn không phải là người thực hiện nhiệm vụ này");
    }

    if(nhiemVu.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException("Nhiệm vụ đã hoàn thành, không thể đổi trạng thái");
    }

    const quyTrinh = await this.prisma.quyTrinh.findUnique({
      where:{
        boPhanId: nhiemVu.boPhanQuanLyId
      },
    })

    if(!quyTrinh){
      throw new NotFoundException("Không thể tìm thấy quy trình");
    }

    const kpiChot = await this.prisma.kpiChot.findUnique({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId: userId}
      }
    })

    if(kpiChot){
      throw new BadRequestException("Bạn đã chốt KPI cho nhiệm vụ này, không thể đổi trạng thái");
    }

    const denBuoc = await this.kiemTraChuyenBuocHopLe(quyTrinh.id, nhiemVuNguoiThucHien.buocQuyTrinhId, dto.buocQuyTrinhId);

    return await this.prisma.nhiemVuNguoiThucHien.update({
      where:{
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId: userId}
      },
      data:{
        buocQuyTrinhId: dto.buocQuyTrinhId,
        ngayHoanThanh: denBuoc.laBuocCuoi ? new Date() : null
      }
    });
  }

  async xacNhanHoanThanh(nhiemVuId: string, userId: string){
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null,
        boPhanQuanLy:{
          ngungHoatDong: false
        }
      },
      include:{
        nguoiThucHien:{
          include:{
            buocQuyTrinh: true
          }
        },
        nhiemVuCon:{
          where:{
            deletedAt: null,
          },
          include:{
            buocQuyTrinh: true
          }
        },
        congThuc: true
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    if(nhiemVu.coHieuLuc !== true){
      throw new BadRequestException("Nhiệm vụ hiện chưa có hiệu lực");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_SUA, nhiemVu.boPhanQuanLyId);

    if(nhiemVu.nguoiThucHien.length <= 0){
      throw new BadRequestException("Nhiệm vụ này không có ai đang thực hiện");
    }

    if(!nhiemVu.nguoiThucHien.every((n) => n.buocQuyTrinh?.laBuocCuoi === true)){
      throw new BadRequestException("Chưa phải tất cả người thực hiện để đạt bước cuối");
    }

    if(nhiemVu.nhiemVuCon.some((con) => !con.buocQuyTrinh?.laBuocCuoi)){
      throw new BadRequestException("Còn nhiệm vụ con chưa hoàn thành");
    }

    if (nhiemVu.congThuc) {
      const chiSo = await this.layChiSoCuaCongThuc(nhiemVu.congThuc, nhiemVu.boPhanQuanLyId);
      const soGiaTri = await this.prisma.giaTriChiSo.count({
        where: {
          nhiemVuId, 
          chiSoId: {
           in: chiSo.map((c) => c.id) 
          } 
        } 
      });
      
      if (soGiaTri < nhiemVu.nguoiThucHien.length * chiSo.length){
        throw new BadRequestException('Thiếu chỉ sổ để tính KPI');
      } 
    }

    const buocCuoi = await this.prisma.buocQuyTrinh.findFirst({
      where:{
        quyTrinh:{
          boPhanId: nhiemVu.boPhanQuanLyId,
        },
        laBuocCuoi: true
      },
    })

    if(!buocCuoi){
      throw new NotFoundException("Không tìm thấy bước cuối để chuyển");
    }

    return this.prisma.nhiemVu.update({
      where:{
        id: nhiemVuId
      },
      data: {
        buocQuyTrinhId: buocCuoi.id
      }
    })

  }

  // ==============
  // Chỉ số
  // ==============
  private async layChiSoCuaCongThuc(congThuc: { bieuThuc: string; bieuThucToiDa: string | null }, boPhanId: string){
    const bien = this.boTinhCongThuc.trichXuatBien(congThuc.bieuThuc);

    if (congThuc.bieuThucToiDa){
      bien.push(...this.boTinhCongThuc.trichXuatBien(congThuc.bieuThucToiDa));
    }

    return this.prisma.chiSo.findMany({
      where:{
         boPhanId, khoa: {
           in: bien
          } 
        }, 
      select:{ 
        id: true,
        khoa: true,
        ten: true,
        donViDo: true,
        nhom: true
      },
    })
  }

  private async kiemTraCapNhapChiSo(userId: string, nguoiDuocNhapId: string, boPhanId: string){
    const conHieuLuc = [{ ngayKetThuc: null }, { ngayKetThuc: { gte: new Date() } }];

    // Không còn là thành viên bộ phận này thì coi như thành viên thường
    const nguoiDuocNhap = await this.prisma.thanhVienBoPhan.findFirst({
      where:{ nguoiDungId: nguoiDuocNhapId, boPhanId, OR: conHieuLuc },
      select:{ capBac: true }
    })

    const boPhan = await this.prisma.boPhan.findUnique({
      where:{
        id: boPhanId
      },
      select:{
        boPhanChaId: true
      }
    })

    if(!boPhan){
      throw new NotFoundException("Không tìm thấy bộ phận này");
    }

    const laTruongGoc = nguoiDuocNhap?.capBac === CapBac.TRUONG && !boPhan.boPhanChaId;

    // Đặt trước ADMIN: ADMIN cũng không được tự nhập
    if(userId === nguoiDuocNhapId){
      if(laTruongGoc) return;
      throw new ForbiddenException("Bạn không thể tự nhập chỉ số cho bản thân mình");
    }

    if(await this.permission.laAdmin(userId)) return;

    // Trưởng do Trưởng bộ phận cha nhập, Phó do Trưởng cùng bộ phận nhập
    if(nguoiDuocNhap?.capBac === CapBac.TRUONG || nguoiDuocNhap?.capBac === CapBac.PHO){
      const boPhanCanXet = nguoiDuocNhap.capBac === CapBac.TRUONG ? boPhan.boPhanChaId : boPhanId;

      const truong = boPhanCanXet && await this.prisma.thanhVienBoPhan.findFirst({
        where:{
          nguoiDungId: userId,
          boPhanId: boPhanCanXet,
          capBac: CapBac.TRUONG,
          boPhan: { ngungHoatDong: false },
          OR: conHieuLuc
        }
      })

      if(!truong){
        throw new ForbiddenException("Bạn không đủ cấp bậc để nhập chỉ số cho người này");
      }
      return;
    }

    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_NHAP_CHI_SO, boPhanId);
  }

  private async duocPhepNhap(userId: string, nguoiDuocNhapId: string, boPhanId: string){
    try {
      await this.kiemTraCapNhapChiSo(userId, nguoiDuocNhapId, boPhanId);
      return true;
    } catch (error: unknown) {
      if(error instanceof ForbiddenException) return false;
      throw error;
    }
  }

  // Lọc người thực hiện mà userId được nhập chỉ số, cùng luật với kiemTraCapNhapChiSo
  private async layDieuKienDuocNhap(userId: string): Promise<Prisma.NhiemVuNguoiThucHienWhereInput[]>{
    const conHieuLuc = [{ ngayKetThuc: null }, { ngayKetThuc: { gte: new Date() } }];

    const [boPhanCoQuyen, dsLamTruong] = await Promise.all([
      this.permission.layBoPhanCoQuyen(userId, QUYEN.NHIEM_VU_NHAP_CHI_SO),
      this.prisma.thanhVienBoPhan.findMany({
        where: { nguoiDungId: userId, capBac: CapBac.TRUONG, boPhan: { ngungHoatDong: false }, OR: conHieuLuc },
        select: { boPhanId: true },
      }),
    ]);
    const boPhanLamTruong = dsLamTruong.map((x) => x.boPhanId);
    const dsBoPhan = [...new Set([...boPhanCoQuyen, ...boPhanLamTruong])];
    if(dsBoPhan.length === 0) return [];

    const [dsLanhDao, dsTruongCon] = await Promise.all([
      this.prisma.thanhVienBoPhan.findMany({
        where: { boPhanId: { in: dsBoPhan }, capBac: { in: [CapBac.TRUONG, CapBac.PHO] }, OR: conHieuLuc },
        select: { nguoiDungId: true, boPhanId: true, capBac: true },
      }),
      this.prisma.thanhVienBoPhan.findMany({
        where: { capBac: CapBac.TRUONG, boPhan: { boPhanChaId: { in: boPhanLamTruong } }, OR: conHieuLuc },
        select: { nguoiDungId: true, boPhanId: true },
      }),
    ]);

    // Trong cùng bộ phận: không ai ở đây nhập cho Trưởng, còn Phó chỉ Trưởng mới nhập
    const cungBoPhan = dsBoPhan.map((boPhanId) => ({
      boPhanId,
      nguoiDungId: {
        notIn: [
          userId,
          ...dsLanhDao
            .filter((x) => x.boPhanId === boPhanId && (x.capBac === CapBac.TRUONG || !boPhanLamTruong.includes(boPhanId)))
            .map((x) => x.nguoiDungId),
        ],
      },
    }));

    const truongCon = dsTruongCon
      .filter((x) => x.nguoiDungId !== userId)
      .map((x) => ({ nguoiDungId: x.nguoiDungId, boPhanId: x.boPhanId }));

    return [...cungBoPhan, ...truongCon];
  }

  private async kiemTraNhapChiSo(nhiemVuId: string, userId: string, nhom: NhomChiSo, danhSach: GiaTriChiSoItemDto[], dsNguoiDuocNhap: { nguoiDungId: string; boPhanId: string }[]){
    const dsId = danhSach.map((x) => x.chiSoId);
    if (new Set(dsId).size !== dsId.length){
      throw new BadRequestException('Mỗi chỉ số chỉ được gửi một lần');
    }

    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null,
        boPhanQuanLy:{
          ngungHoatDong: false
        }
      },
      include:{
        buocQuyTrinh: true,
        congThuc: true
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ này");
    }

    // Chưa có người thực hiện thì vẫn phải có quyền nhập, tránh lộ trạng thái nhiệm vụ
    if(dsNguoiDuocNhap.length === 0){
      await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.NHIEM_VU_NHAP_CHI_SO, nhiemVu.boPhanQuanLyId);
    }

    // Cấp bậc xét theo bộ phận mà người thực hiện làm thay mặt, không theo bộ phận quản lý.
    // Giá trị dùng chung: người nhập phải đủ cấp với từng người được nhập
    for (const nguoi of dsNguoiDuocNhap){
      await this.kiemTraCapNhapChiSo(userId, nguoi.nguoiDungId, nguoi.boPhanId);
    }

    if(nhiemVu.coHieuLuc !== true){
      throw new BadRequestException("Nhiệm vụ hiện chưa có hiệu lực");
    }

    if(nhiemVu.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException('Nhiệm vụ này đã hoàn thành')
    }

    if(!nhiemVu.congThuc){
      throw new BadRequestException("Nhiệm vụ này chưa có công thức để tính KPI");
    }

    const chiSo = await this.layChiSoCuaCongThuc(nhiemVu.congThuc, nhiemVu.boPhanQuanLyId);
    const idHopLe = new Set(chiSo.filter((c) => c.nhom === nhom).map((c) => c.id));

    if (dsId.some((id) => !idHopLe.has(id))){
      throw new BadRequestException('Chỉ số không hợp lệ');
    }
  }

  async nhapMucTieu(nhiemVuId: string, dto: NhapChiSoDto, userId: string) {
    const nguoiThucHien = await this.prisma.nhiemVuNguoiThucHien.findMany({
      where:{
        nhiemVuId
      }
    })

    await this.kiemTraNhapChiSo(nhiemVuId, userId, NhomChiSo.MUC_TIEU , dto.danhSach, nguoiThucHien);

    if(nguoiThucHien.length === 0){
      throw new BadRequestException("Nhiệm vụ này hiện tại không có ai thực hiện");
    }

    const kpiChot = await this.prisma.kpiChot.findFirst({
      where: {
        nhiemVuId 
      } 
    });
    
    if (kpiChot){
      throw new BadRequestException('Nhiệm vụ này đã chốt KPI, không thể thay đổi');
    }

    return await this.prisma.$transaction(async (tx) => {
      for (const nguoi of nguoiThucHien) for (const muc of dto.danhSach) {
         await tx.giaTriChiSo.upsert({
          where:{ 
            nhiemVuId_nguoiDungId_chiSoId: { nhiemVuId, nguoiDungId: nguoi.nguoiDungId, chiSoId: muc.chiSoId } 
          },
          create: { nhiemVuId, nguoiDungId: nguoi.nguoiDungId, chiSoId: muc.chiSoId, giaTri: muc.giaTri },
          update: { giaTri: muc.giaTri },
        })
      }
    })
  }

  async nhapKetQua(nhiemVuId: string, nguoiDungId: string, dto: NhapChiSoDto, userId: string) {
    const nguoi = await this.prisma.nhiemVuNguoiThucHien.findUnique({
      where: { 
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId} 
      }, 
      include: {
        buocQuyTrinh: true 
      },
    })

    await this.kiemTraNhapChiSo(nhiemVuId, userId, NhomChiSo.KET_QUA, dto.danhSach, nguoi ? [nguoi] : []);

    if(!nguoi){
      throw new NotFoundException("Không tìm thấy người thực hiện nhiệm vụ");
    }

    if (!nguoi.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException('Người thực hiện chưa đạt bước cuối cùng của nhiệm vụ');
    }

    const kpiChot = await this.prisma.kpiChot.findUnique({ 
      where: {
        nhiemVuId_nguoiDungId: {nhiemVuId, nguoiDungId}
       } 
    });
    
    if (kpiChot){
      throw new BadRequestException('Người đã chốt KPI, không thể nhập kết quả');
    }

    return await this.prisma.$transaction(async (tx) => {
      for (const muc of dto.danhSach) {
        await tx.giaTriChiSo.upsert({
          where:{ 
            nhiemVuId_nguoiDungId_chiSoId: { nhiemVuId, nguoiDungId, chiSoId: muc.chiSoId } 
          },
          create: { nhiemVuId, nguoiDungId, chiSoId: muc.chiSoId, giaTri: muc.giaTri },
          update: { giaTri: muc.giaTri },
        })
      }
    })


  }

  // ==============
  // KR
  // ==============
  private async kiemTraNhiemVuLienKet(nhiemVuId: string, userId: string, maQuyen: MaQuyen){
    const nhiemVu = await this.prisma.nhiemVu.findUnique({
      where:{
        id: nhiemVuId,
        deletedAt: null,
        boPhanQuanLy:{
          ngungHoatDong: false
        }
      },
      include:{
        buocQuyTrinh:{
          select:{
            laBuocCuoi: true
          }
        }
      }
    })

    if(!nhiemVu){
      throw new NotFoundException("Không tìm thấy nhiệm vụ");
    }

    await this.permission.kiemTraQuyenTrongBoPhan(userId, maQuyen, nhiemVu.boPhanQuanLyId);

    if(!nhiemVu.coHieuLuc){
      throw new BadRequestException("Nhiệm vụ chưa có hiệu lực");
    }

    if(nhiemVu.buocQuyTrinh?.laBuocCuoi){
      throw new BadRequestException("Nhiệm vụ này đã hoàn thành, không thể liên kết");
    }

    return nhiemVu
  }
  
  async lienKetKetQuaChinh(nhiemVuId: string, dto: LienKetQuaChinhDto, userId: string) {
    const nhiemVu = await this.kiemTraNhiemVuLienKet(nhiemVuId, userId, QUYEN.NHIEM_VU_LIEN_KET_OKR);
    await this.permission.kiemTraQuyenTrongBoPhan(userId, QUYEN.KET_QUA_CHINH_XEM, nhiemVu.boPhanQuanLyId);

    const kr = await this.prisma.ketQuaChinh.findUnique({
      where: { id: dto.ketQuaChinhId, mucTieu: { deletedAt: null } },
      select: { mucTieu: { select: { boPhanId: true } } },
    });

    if (!kr) {
      throw new NotFoundException('Không tìm thấy kết quả chính');
    }

    if (kr.mucTieu.boPhanId !== nhiemVu.boPhanQuanLyId) {
      throw new BadRequestException('Kết quả chính này không thuộc bộ phận');
    }

    return this.prisma.nhiemVuKetQuaChinh.create({
      data: { nhiemVuId, ketQuaChinhId: dto.ketQuaChinhId },
    }).catch(xuLyLoiLienKet);
  }

  async goKetQuaChinh(nhiemVuId: string, ketQuaChinhId: string, userId: string) {
    await this.kiemTraNhiemVuLienKet(nhiemVuId, userId, QUYEN.NHIEM_VU_LIEN_KET_OKR);

    return this.prisma.nhiemVuKetQuaChinh.delete({
      where: { nhiemVuId_ketQuaChinhId: { nhiemVuId, ketQuaChinhId } },
    }).catch(xuLyLoiLienKet);
  }

  async lienKetVanBan(nhiemVuId: string, dto: LienKetVanBanDto, userId: string) {
    await this.kiemTraNhiemVuLienKet(nhiemVuId, userId, QUYEN.NHIEM_VU_SUA);

    const vanBan = await this.prisma.vanBan.findUnique({
      where: { id: dto.vanBanId },
      select: { trangThai: true },
    });

    if (!vanBan || vanBan.trangThai === TrangThaiVanBan.DA_AN) {
      throw new NotFoundException('Không tìm thấy văn bản này');
    }
    if (vanBan.trangThai !== TrangThaiVanBan.CON_HIEU_LUC) {
      throw new BadRequestException('Không thể liên kết văn bản đã hết hiệu lực');
    }

    return this.prisma.vanBanNhiemVu.create({
      data: { nhiemVuId, vanBanId: dto.vanBanId },
    }).catch(xuLyLoiLienKet);
  }

  async goVanBan(nhiemVuId: string, vanBanId: string, userId: string) {
    await this.kiemTraNhiemVuLienKet(nhiemVuId, userId, QUYEN.NHIEM_VU_SUA);

    return this.prisma.vanBanNhiemVu.delete({
      where: {
        vanBanId_nhiemVuId: { vanBanId, nhiemVuId },
        vanBan: { trangThai: { not: TrangThaiVanBan.DA_AN } },
      },
    }).catch(xuLyLoiLienKet);
  }
}

function xuLyLoiLienKet(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictException('Liên kết này đã tồn tại');
    }
    if (error.code === 'P2025') {
      throw new NotFoundException('Không tìm thấy liên kết này');
    }
  }
  throw error;
}
