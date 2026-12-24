import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateQuyTrinhDto } from './create-quy-trinh.dto.js';

export class UpdateQuyTrinhDto extends PartialType(OmitType(CreateQuyTrinhDto, ['boPhanId'] as const)) {}
