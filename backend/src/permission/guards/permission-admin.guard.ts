import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionService } from "../permission.service.js";
import type { AuthUser } from "../../auth/types/jwt-payload.type.js";

@Injectable()
export class AdminGuard implements CanActivate {
    constructor(private reflector: Reflector, private permissionService: PermissionService) {}
    async canActivate(context: ExecutionContext): Promise<boolean> {

        const user: AuthUser = context.switchToHttp().getRequest().user;
        const isAdmin = await this.permissionService.checkAdmin(user.id);
        if(!isAdmin){
            throw new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này!');
        }
        return true;
        
    }
}