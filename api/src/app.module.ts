
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { PlotModule } from './plot/plot.module';
import { FocusModule } from './focus/focus.module';


@Module({
  imports: [AuthModule, PrismaModule, PlotModule, FocusModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

