import { PartialType } from '@nestjs/mapped-types';
import { CreateBuocQuyTrinhDto } from './create-buoc-quy-trinh.dto.js';

export class UpdateBuocQuyTrinhDto extends PartialType(CreateBuocQuyTrinhDto) {}
