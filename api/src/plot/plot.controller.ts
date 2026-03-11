import { Body, Controller, Get, Req, UseGuards, Post } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlotService } from './plot.service';
import { PlaceItemDto } from './dto/place-item.dto';

@Controller('plot')
export class PlotController {
  constructor(private readonly plotService: PlotService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    const userId = req.user.userId as string;
    return this.plotService.me(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('place')
  place(@Req() req: any, @Body() dto: PlaceItemDto) {
    const userId = req.user.userId as string;
    return this.plotService.place(userId, dto.catalogItemCode, dto.x, dto.y);
  }
}