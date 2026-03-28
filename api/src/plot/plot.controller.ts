import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlotService } from './plot.service';
import { PlaceItemDto } from './dto/place-item.dto';
import { MoveItemDto } from './dto/move-item.dto';

@Controller('plot')
export class PlotController {
  constructor(private readonly plotService: PlotService) { }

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

  @UseGuards(JwtAuthGuard)
  @Get('items')
  items(@Req() req: any) {
    const userId = req.user.userId as string;
    return this.plotService.items(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('item/:id')
  remove(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId as string;
    return this.plotService.remove(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('item/:id')
  item(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId as string;
    return this.plotService.item(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('item/:id/move')
  move(@Req() req: any, @Param('id') id: string, @Body() dto: MoveItemDto) {
    const userId = req.user.userId as string;
    return this.plotService.move(userId, id, dto.x, dto.y);
  }
}