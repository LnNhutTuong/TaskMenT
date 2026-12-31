import { IsUUID } from "class-validator";

export class LienKetQuaChinhDto {
    @IsUUID()
    ketQuaChinhId: string
}