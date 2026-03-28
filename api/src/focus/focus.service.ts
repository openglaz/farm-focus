import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FocusService {
  constructor(private readonly prisma: PrismaService) { }
  private buildTimer(session: any) {
    const now = new Date();

    const elapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.startedAt.getTime()) / 1000),
    );

    const plannedSeconds = session.durationMinutes * 60;

    const remainingSeconds = Math.max(0, plannedSeconds - elapsedSeconds);

    const expectedFinishAt = new Date(
      session.startedAt.getTime() + plannedSeconds * 1000,
    );

    return {
      elapsedSeconds,
      remainingSeconds,
      expectedFinishAt,
    };
  }

  async me(userId: string) {
    const session = await this.prisma.focusSession.findFirst({
      where: { userId, status: 'ACTIVE' },
    });

    if (!session) {
      return { status: 'IDLE' };
    }

    const timer = this.buildTimer(session);

    return {
      id: session.id,
      status: session.status,
      durationMinutes: session.durationMinutes,
      startedAt: session.startedAt,
      placedItemId: session.placedItemId,
      ...timer,
    };
  }
  async start(userId: string, durationMinutes: number, placedItemId: string) {
    const active = await this.prisma.focusSession.findFirst({
      where: { userId, status: 'ACTIVE' },
      select: { id: true },
    });

    if (active) {
      throw new BadRequestException('Focus session already active');
    }

    const placedItem = await this.prisma.placedItem.findFirst({
      where: {
        id: placedItemId,
        plot: {
          userId,
        },
      },
      select: { id: true },
    });

    if (!placedItem) {
      throw new BadRequestException('Placed item not found or does not belong to user');
    }

    const session = await this.prisma.focusSession.create({
      data: {
        userId,
        durationMinutes,
        placedItemId,
      },
      select: {
        id: true,
        durationMinutes: true,
        startedAt: true,
        status: true,
        placedItemId: true,
      },
    });

    return session;
  }

  async finish(userId: string) {
    const session = await this.prisma.focusSession.findFirst({
      where: { userId, status: 'ACTIVE' },
    });

    if (!session) {
      throw new BadRequestException('No active focus session');
    }

    const now = new Date();
    const elapsedSeconds = Math.floor(
      (now.getTime() - session.startedAt.getTime()) / 1000,
    );

    const plannedSeconds = session.durationMinutes * 60;
    const creditedSeconds = Math.max(0, Math.min(elapsedSeconds, plannedSeconds));

    const finished = await this.prisma.focusSession.update({
      where: { id: session.id },
      data: {
        status: 'FINISHED',
        finishedAt: now,
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        focusSecondsTotal: {
          increment: creditedSeconds,
        },
      },
    });

    const updatedPlacedItem = await this.prisma.placedItem.update({
      where: { id: session.placedItemId },
      data: {
        progressSeconds: {
          increment: creditedSeconds,
        },
      },
      select: {
        id: true,
        progressSeconds: true,
      },
    });

    return {
      session: finished,
      creditedSeconds,
      placedItem: updatedPlacedItem,
    };
  }

  async history(userId: string) {
    return this.prisma.focusSession.findMany({
      where: { userId },
      select: {
        id: true,
        durationMinutes: true,
        startedAt: true,
        finishedAt: true,
        status: true,
        placedItemId: true,
        placedItem: {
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
        },
      },
      orderBy: {
        startedAt: 'desc',
      },
    });
  }

  async cancel(userId: string) {
    const session = await this.prisma.focusSession.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        durationMinutes: true,
        startedAt: true,
        placedItemId: true,
        status: true,
      },
    });

    if (!session) {
      throw new BadRequestException('No active focus session');
    }

    const cancelled = await this.prisma.focusSession.update({
      where: { id: session.id },
      data: {
        status: 'CANCELLED',
        finishedAt: new Date(),
      },
      select: {
        id: true,
        durationMinutes: true,
        startedAt: true,
        finishedAt: true,
        placedItemId: true,
        status: true,
      },
    });

    return {
      cancelled: true,
      session: cancelled,
    };
  }

  async stats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { focusSecondsTotal: true },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    return {
      totalFocusSeconds: user.focusSecondsTotal,
      totalFocusMinutes: Math.floor(user.focusSecondsTotal / 60),
    };
  }


}