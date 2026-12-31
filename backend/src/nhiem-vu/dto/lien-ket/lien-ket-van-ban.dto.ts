import { IsUUID } from "class-validator";

export class LienKetVanBanDto {
    @IsUUID()
    vanBanId: string;
}