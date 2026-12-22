import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateKetQuaChinhDto } from './create-ket-qua-chinh.dto.js';

export class UpdateKetQuaChinhDto extends PartialType(OmitType(CreateKetQuaChinhDto, ["mucTieuId"])) {}
