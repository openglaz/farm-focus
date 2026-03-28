import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlotService {
  constructor(private readonly prisma: PrismaService) { }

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

  async items(userId: string) {
    const plot = await this.prisma.plot.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!plot) {
      throw new BadRequestException('Plot not found');
    }

    const items = await this.prisma.placedItem.findMany({
      where: { plotId: plot.id },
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
            growthTotalSeconds: true,
            stagesCount: true,
          },
        },
      },
      orderBy: [{ y: 'asc' }, { x: 'asc' }],
    });

    return items.map((item) => ({
      ...item,
      growth: this.getGrowthInfo(
        item.catalogItem.kind,
        item.progressSeconds,
        item.catalogItem.growthTotalSeconds,
        item.catalogItem.stagesCount,
      ),
    }));
  }

  async item(userId: string, placedItemId: string) {
    const item = await this.prisma.placedItem.findFirst({
      where: {
        id: placedItemId,
        plot: {
          userId,
        },
      },
      select: {
        id: true,
        x: true,
        y: true,
        progressSeconds: true,
        createdAt: true,
        updatedAt: true,
        catalogItem: {
          select: {
            code: true,
            name: true,
            kind: true,
            growthTotalSeconds: true,
            stagesCount: true,
          },
        },
      },
    });

    if (!item) {
      throw new BadRequestException('Placed item not found or does not belong to user');
    }

    return {
      ...item,
      growth: this.getGrowthInfo(
        item.catalogItem.kind,
        item.progressSeconds,
        item.catalogItem.growthTotalSeconds,
        item.catalogItem.stagesCount,
      ),
    };
  }

  async move(userId: string, placedItemId: string, x: number, y: number) {
    const item = await this.prisma.placedItem.findFirst({
      where: {
        id: placedItemId,
        plot: {
          userId,
        },
      },
      select: {
        id: true,
        plotId: true,
        x: true,
        y: true,
        plot: {
          select: {
            width: true,
            height: true,
          },
        },
        catalogItem: {
          select: {
            code: true,
            name: true,
            kind: true,
          },
        },
      },
    });

    if (!item) {
      throw new BadRequestException('Placed item not found or does not belong to user');
    }

    if (x >= item.plot.width || y >= item.plot.height) {
      throw new BadRequestException('Coordinates are out of plot bounds');
    }

    // Если координаты те же самые — просто возвращаем текущее состояние
    if (item.x === x && item.y === y) {
      return {
        moved: false,
        item: {
          id: item.id,
          x: item.x,
          y: item.y,
          catalogItem: item.catalogItem,
        },
      };
    }

    const occupied = await this.prisma.placedItem.findFirst({
      where: {
        plotId: item.plotId,
        x,
        y,
        NOT: {
          id: item.id,
        },
      },
      select: { id: true },
    });

    if (occupied) {
      throw new ConflictException('Cell is already occupied');
    }
    const activeSession = await this.prisma.focusSession.findFirst({
      where: {
        placedItemId,
        status: 'ACTIVE',
      },
      select: { id: true },
    });

    if (activeSession) {
      throw new ConflictException('Cannot move item with active focus session');
    }
    const updated = await this.prisma.placedItem.update({
      where: { id: item.id },
      data: { x, y },
      select: {
        id: true,
        x: true,
        y: true,
        updatedAt: true,
        catalogItem: {
          select: {
            code: true,
            name: true,
            kind: true,
          },
        },
      },
    });

    return {
      moved: true,
      item: updated,
    };
  }

  async remove(userId: string, placedItemId: string) {
    const placedItem = await this.prisma.placedItem.findFirst({
      where: {
        id: placedItemId,
        plot: {
          userId,
        },
      },
      select: {
        id: true,
        x: true,
        y: true,
        catalogItem: {
          select: {
            code: true,
            name: true,
            kind: true,
          },
        },
      },
    });

    if (!placedItem) {
      throw new BadRequestException('Placed item not found or does not belong to user');
    }

    await this.prisma.placedItem.delete({
      where: { id: placedItemId },
    });

    const activeSession = await this.prisma.focusSession.findFirst({
      where: {
        placedItemId,
        status: 'ACTIVE',
      },
      select: { id: true },
    });

    if (activeSession) {
      throw new ConflictException('Cannot delete item with active focus session');
    }

    return {
      deleted: true,
      item: placedItem,
    };
  }

  private getGrowthInfo(
    kind: string,
    progressSeconds: number,
    growthTotalSeconds: number | null,
    stagesCount: number,
  ) {
    if (!growthTotalSeconds || growthTotalSeconds <= 0 || stagesCount <= 0) {
      return {
        progressPercent: 0,
        stage: 0,
        stageLabel: 'static',
        isComplete: true,
      };
    }

    const safeProgress = Math.max(0, progressSeconds);
    const clampedProgress = Math.min(safeProgress, growthTotalSeconds);

    const progressPercent = Math.floor((clampedProgress / growthTotalSeconds) * 100);
    const rawStage = Math.floor((clampedProgress / growthTotalSeconds) * stagesCount);
    const stage = Math.min(rawStage, stagesCount - 1);
    const isComplete = clampedProgress >= growthTotalSeconds;

    const treeLabels = ['seed', 'sprout', 'young_tree', 'mature_tree'];
    const pathLabels = ['planned', 'half_built', 'complete'];

    let stageLabel = `stage_${stage}`;

    if (kind === 'TREE') {
      stageLabel = treeLabels[Math.min(stage, treeLabels.length - 1)];
    } else if (kind === 'PATH') {
      stageLabel = pathLabels[Math.min(stage, pathLabels.length - 1)];
    }

    return {
      progressPercent,
      stage,
      stageLabel,
      isComplete,
    };
  }
}