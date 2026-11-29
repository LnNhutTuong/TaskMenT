import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionService } from "../permission.service.js";
import { PERMISSION_KEY } from "../decorators/permission.decoration.js";

@Injectable()
export class QuyenHeThongGuard implements CanActivate {
    constructor(private reflector: Reflector, private permissionService: PermissionService) {}
    async canActivate(context: ExecutionContext): Promise<boolean> {
        
        const maQuyen = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [context.getHandler(), context.getClass()])

        if(!maQuyen){
            throw new ForbiddenException('Route này chưa khai báo quyền');
        }

        const req = context.switchToHttp().getRequest();

        if(!req.user){
            throw new ForbiddenException('Bạn chưa đăng nhập');
        }

        await this.permissionService.kiemTraQuyenToanHeThong(req.user.id, maQuyen);
        return true;
    }
}