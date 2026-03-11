import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlotService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string) {
    const plot = await this.prisma.plot.findUnique({
      where: { userId },
      select: { width: true, height: true, createdAt: true },
    });

    return plot;
  }

  async place(userId: string, catalogItemCode: string, x: number, y: number) {
    const plot = await this.prisma.plot.findUnique({
      where: { userId },
      select: { id: true, width: true, height: true },
    });

    if (!plot) {
      throw new NotFoundException('Plot not found');
    }

    if (x >= plot.width || y >= plot.height) {
      throw new BadRequestException('Coordinates are out of plot bounds');
    }

    const existing = await this.prisma.placedItem.findUnique({
      where: {
        plotId_x_y: {
          plotId: plot.id,
          x,
          y,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Cell is already occupied');
    }

    const catalogItem = await this.prisma.catalogItem.findUnique({
      where: { code: catalogItemCode },
      select: { id: true, code: true, name: true, kind: true },
    });

    if (!catalogItem) {
      throw new NotFoundException('Catalog item not found');
    }

    const placedItem = await this.prisma.placedItem.create({
      data: {
        plotId: plot.id,
        catalogItemId: catalogItem.id,
        x,
        y,
      },
      select: {
        id: true,
        x: true,
        y: true,
        progressSeconds: true,
        createdAt: true,
        catalogItem: {
          select: {
            code: true,
            name: true,
            kind: true,
          },
        },
      },
    });

    return placedItem;
  }
}