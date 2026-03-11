import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FocusService {
  constructor(private readonly prisma: PrismaService) {}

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
    if (!session) throw new BadRequestException('No active focus session');

    // Сколько реально прошло секунд (защита от “накрутки”)
    const now = new Date();
    const elapsedSeconds = Math.floor((now.getTime() - session.startedAt.getTime()) / 1000);

    const plannedSeconds = session.durationMinutes * 60;

    // Что засчитываем:
    // - если пользователь закончил раньше — засчитываем фактически прошедшее (но не больше плана)
    // - если позже — засчитываем максимум план
    const creditedSeconds = Math.max(0, Math.min(elapsedSeconds, plannedSeconds));

    // 1) закрываем сессию
    const finished = await this.prisma.focusSession.update({
      where: { id: session.id },
      data: { status: 'FINISHED', finishedAt: now },
      select: { id: true, durationMinutes: true, startedAt: true, finishedAt: true, status: true },
    });

    // 2) начисляем “время фокуса” пользователю
    await this.prisma.user.update({
      where: { id: userId },
      data: { focusSecondsTotal: { increment: creditedSeconds } },
    });

    return { session: finished, creditedSeconds };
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

async me(userId: string) {
  const session = await this.prisma.focusSession.findFirst({
    where: {
      userId,
      status: 'ACTIVE',
    },
    select: {
      id: true,
      startedAt: true,
      durationMinutes: true,
      status: true,
    },
  });

  if (!session) {
    return { status: 'IDLE' };
  }

  return session;
}
}