import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CatalogService {
    constructor(private readonly prisma: PrismaService) { }

    async list() {
        return this.prisma.catalogItem.findMany({
            select: {
                id: true,
                code: true,
                name: true,
                kind: true,
                growthTotalSeconds: true,
                stagesCount: true,
            },
            orderBy: [
                { kind: 'asc' },
                { name: 'asc' },
            ],
        });
    }
}