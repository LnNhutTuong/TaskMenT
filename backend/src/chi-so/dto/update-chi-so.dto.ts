import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateChiSoDto } from './create-chi-so.dto.js';

export class UpdateChiSoDto extends PartialType(OmitType(CreateChiSoDto, ['boPhanId'])) {}
