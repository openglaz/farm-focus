import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
    constructor(private readonly prisma: PrismaService) { }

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

    async getDashboard(userId: string) {
        const plot = await this.prisma.plot.findUnique({
            where: { userId },
            select: {
                id: true,
                width: true,
                height: true,
                createdAt: true,
            },
        });

        if (!plot) {
            throw new BadRequestException('Plot not found');
        }

        const itemsRaw = await this.prisma.placedItem.findMany({
            where: { plotId: plot.id },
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
            orderBy: [{ y: 'asc' }, { x: 'asc' }],
        });

        const items = itemsRaw.map((item) => ({
            ...item,
            growth: this.getGrowthInfo(
                item.catalogItem.kind,
                item.progressSeconds,
                item.catalogItem.growthTotalSeconds,
                item.catalogItem.stagesCount,
            ),
        }));

        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                focusSecondsTotal: true,
            },
        });

        if (!user) {
            throw new BadRequestException('User not found');
        }

        const activeFocusSessionRaw = await this.prisma.focusSession.findFirst({
            where: {
                userId,
                status: 'ACTIVE',
            },
            orderBy: {
                startedAt: 'desc',
            },
        });

        let activeFocusSession;

        if (!activeFocusSessionRaw) {
            activeFocusSession = { status: 'IDLE' };
        } else {
            const now = new Date();

            const elapsedSeconds = Math.floor(
                (now.getTime() - activeFocusSessionRaw.startedAt.getTime()) / 1000,
            );

            const plannedSeconds = activeFocusSessionRaw.durationMinutes * 60;

            const remainingSeconds = Math.max(0, plannedSeconds - elapsedSeconds);

            const expectedFinishAt = new Date(
                activeFocusSessionRaw.startedAt.getTime() + plannedSeconds * 1000,
            );

            activeFocusSession = {
                id: activeFocusSessionRaw.id,
                status: activeFocusSessionRaw.status,
                durationMinutes: activeFocusSessionRaw.durationMinutes,
                startedAt: activeFocusSessionRaw.startedAt,
                placedItemId: activeFocusSessionRaw.placedItemId,
                elapsedSeconds,
                remainingSeconds,
                expectedFinishAt,
            };
        }

        return {
            plot: {
                width: plot.width,
                height: plot.height,
                createdAt: plot.createdAt,
            },
            items,
            focusStats: {
                totalFocusSeconds: user.focusSecondsTotal,
                totalFocusMinutes: Math.floor(user.focusSecondsTotal / 60),
            },
            activeFocusSession: activeFocusSession ?? { status: 'IDLE' },
        };
    }
}