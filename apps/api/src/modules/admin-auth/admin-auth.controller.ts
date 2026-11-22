import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { loginSchema } from '@repo/validation-schema';
import type { Request, Response } from 'express';

import { getZodError } from '../../lib/utils';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminAuthService } from './admin-auth.service';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(@Inject(AdminAuthService) private readonly auth: AdminAuthService) {}

  @Post('login')
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = await loginSchema.safeParseAsync(body);
    if (!parsed.success) {
      res.status(400);
      return { message: getZodError(parsed.error) };
    }
    return this.auth.login(parsed.data, req, res);
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  async me(@Req() req: Request) {
    if (!req.adminUser) throw new UnauthorizedException();
    return this.auth.me(req.adminUser.id);
  }

  @Post('logout')
  @UseGuards(AdminAuthGuard)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res);
  }
}
