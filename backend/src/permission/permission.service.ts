import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from "../prisma/prisma.service.js"


@Injectable()
export class PermissionService {

    constructor(private readonly prisma: PrismaService) { }

    /** Có phải là Admin không */
    async laAdmin(nguoiDungId: string): Promise<boolean> {
        const dong = await this.prisma.nguoiDungVaiTro.findFirst({
            where: { nguoiDungId, vaiTro: { ma: 'ADMIN' } },
        });
        return !!dong;
    }

    /** Có quyền X ở bộ phận B không */
    async coQuyenTrongBoPhan(nguoiDungId: string, maQuyen: string, boPhanId: string ):Promise<boolean>{
        const isAdmin = await this.laAdmin(nguoiDungId);

        if(isAdmin){
            return true;
        }

        //dòng
        const dong = await this.prisma.thanhVienBoPhan.findFirst({
            where: {
                nguoiDungId, 
                boPhanId, 
                boPhan:{
                    ngungHoatDong: false
                }
                ,
                OR: [
                    { ngayKetThuc: null },
                    { ngayKetThuc: {
                        gte: new Date() } 
                    }
                ],
                vaiTro: { 
                    quyenHan :{ 
                        some: {
                             quyenHan: { ma: maQuyen } 
                            } 
                        }
                    } 
                },
            });
        return !!dong;
    }

    /**
     * Danh sách bộ phận mà người này có quyền `maQuyen` (bộ phận còn hoạt động, chức vụ chưa kết thúc).
     * Khác `coQuyenToanHeThong`: trả về danh sách bộ phận, dùng để lọc dữ liệu theo bộ phận.
     * Không xử lý ADMIN (gọi `laAdmin` trước). Quyền không kế thừa xuống bộ phận con.
     */
    async layBoPhanCoQuyen(nguoiDungId: string, maQuyen: string):Promise<string[]>{
        const dsDong = await this.prisma.thanhVienBoPhan.findMany({
                where: {
                nguoiDungId, 
                boPhan:{
                    ngungHoatDong: false
                }
                ,
                OR: [
                    { ngayKetThuc: null },
                    { ngayKetThuc: {
                        gte: new Date() } 
                    }
                ],
                vaiTro: { 
                    quyenHan :{ 
                        some: {
                             quyenHan: { ma: maQuyen } 
                            } 
                        }
                    } 
                },
                select:{
                    boPhanId: true
                }
            },
        );

        return [...new Set(dsDong.map(d => d.boPhanId))]
    }

    /** Như trên nhưng dùng trong Guard hoặc Service */
    async kiemTraQuyenTrongBoPhan(nguoiDungId: string, maQuyen: string, boPhanId: string){
        const hasPermission = await this.coQuyenTrongBoPhan(nguoiDungId, maQuyen, boPhanId)

        if(!hasPermission){
            throw new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này');
        }
    }

    /** Có quyền X trên hệ thống không */
    async coQuyenToanHeThong(nguoiDungId: string, maQuyen: string):Promise<boolean>{
        if(await this.laAdmin(nguoiDungId)){
            return true;
        }

       const dong = await this.prisma.thanhVienBoPhan.findFirst({
            where: {
                nguoiDungId, 
                boPhan:{
                    ngungHoatDong: false
                }
                ,
                OR: [
                    { ngayKetThuc: null },
                    { ngayKetThuc: {
                        gte: new Date() } 
                    }
                ],
                vaiTro: { 
                    quyenHan :{ 
                        some: {
                             quyenHan: { ma: maQuyen } 
                            } 
                        }
                    } 
                },
            }
        );

        return !!dong;
    }

    /** Như trên nhưng dùng trong Guard hoặc Service */
    async kiemTraQuyenToanHeThong(nguoiDungId: string, maQuyen: string){
        const coQuyen = await this.coQuyenToanHeThong(nguoiDungId, maQuyen);
        if(!coQuyen){
            throw new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này');
        }
    }
}
