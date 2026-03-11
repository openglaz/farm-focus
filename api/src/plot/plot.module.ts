import { Module } from '@nestjs/common';
import { PlotController } from './plot.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { PlotService } from './plot.service';

@Module({
  imports: [PrismaModule],
  controllers: [PlotController],
  providers: [PlotService],
})
export class PlotModule {}