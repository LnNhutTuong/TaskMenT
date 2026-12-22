import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateMucTieuDto } from './create-muc-tieu.dto.js';

export class UpdateMucTieuDto extends PartialType(OmitType(CreateMucTieuDto, ['boPhanId'])) {
    
}
