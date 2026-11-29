import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class QuyenHanService {

  constructor(
    private readonly prisma: PrismaService
  ){}

  async findAll() {
    const dsQuyenHan = await this.prisma.quyenHan.findMany({
      orderBy:{
        ma :'asc'
      }
    });

    const count = dsQuyenHan.length;

    return {count, dsQuyenHan };
  }

}
