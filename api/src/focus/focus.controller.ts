import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FocusService } from './focus.service';
import { StartFocusDto } from './dto/start-focus.dto';

@Controller('focus')
export class FocusController {
  constructor(private readonly focus: FocusService) {}

  // Старт фокус-сессии.
 @UseGuards(JwtAuthGuard)
@Post('start')
start(@Req() req: any, @Body() dto: StartFocusDto) {
  const userId = req.user.userId as string;
  return this.focus.start(userId, dto.durationMinutes, dto.placedItemId);
}

  // Завершение активной фокус-сессии.
  @UseGuards(JwtAuthGuard)
  @Post('finish')
  finish(@Req() req: any) {
    const userId = req.user.userId as string;
    return this.focus.finish(userId);
  }

  // Общая статистика по времени фокуса пользователя.
  @UseGuards(JwtAuthGuard)
  @Get('stats')
  stats(@Req() req: any) {
    const userId = req.user.userId as string;
    return this.focus.stats(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    const userId = req.user.userId as string;
    return this.focus.me(userId);
}
}