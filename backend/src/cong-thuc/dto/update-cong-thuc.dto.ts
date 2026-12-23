import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateCongThucDto } from './create-cong-thuc.dto.js';

export class UpdateCongThucDto extends PartialType(OmitType(CreateCongThucDto, ['boPhanId'])) {}
