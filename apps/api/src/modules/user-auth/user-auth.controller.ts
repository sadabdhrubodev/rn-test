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
import { loginSchema, signupSchema } from '@repo/validation-schema';
import type { Request, Response } from 'express';

import { getZodError } from '../../lib/utils';
import { UserAuthGuard } from './user-auth.guard';
import { UserAuthService } from './user-auth.service';

@Controller('auth')
export class UserAuthController {
  constructor(@Inject(UserAuthService) private readonly auth: UserAuthService) {}

  @Post('signup')
  async signup(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = await signupSchema.safeParseAsync(body);
    if (!parsed.success) {
      res.status(400);
      return { message: getZodError(parsed.error) };
    }
    res.status(201);
    return this.auth.signup(parsed.data, req, res);
  }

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
  @UseGuards(UserAuthGuard)
  async me(@Req() req: Request) {
    if (!req.appUser) throw new UnauthorizedException();
    return this.auth.me(req.appUser.id);
  }

  @Post('logout')
  @UseGuards(UserAuthGuard)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res);
  }
}
