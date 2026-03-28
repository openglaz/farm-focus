
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { PlotModule } from './plot/plot.module';
import { FocusModule } from './focus/focus.module';
import { CatalogModule } from './catalog/catalog.module';
import { DashboardModule } from './dashboard/dashboard.module';


@Module({
  imports: [AuthModule, PrismaModule, PlotModule, FocusModule, CatalogModule, DashboardModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

