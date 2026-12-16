import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { AdminSessionService } from '../../auth/admin-session.service';
import { adminValidationPipe } from './admin-validation.pipe';
import { AdminLoginDto, AdminSessionDto } from './admin.dto';

@ApiTags('administration')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly sessions: AdminSessionService) {}

  @Get('session')
  @ApiOkResponse({ type: AdminSessionDto })
  session(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store');

    return this.sessions.session(req);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Open an eight-hour administrator session using a password.',
  })
  @ApiOkResponse({ type: AdminSessionDto })
  login(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(adminValidationPipe) body: AdminLoginDto,
  ) {
    res.setHeader('Cache-Control', 'no-store');

    return this.sessions.login(req, res, body.username, body.password);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke the current administrator session.' })
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    this.sessions.logout(req, res);
  }
}
