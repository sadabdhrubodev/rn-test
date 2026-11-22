import { Controller, Get, Inject, Query, Res, UseGuards } from '@nestjs/common';
import { listUsersSchema } from '@repo/validation-schema';
import type { Response } from 'express';

import { getZodError } from '../../lib/utils';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { UserManagementService } from './user-management.service';

@Controller('admin/users')
@UseGuards(AdminAuthGuard)
export class UserManagementController {
  constructor(@Inject(UserManagementService) private readonly users: UserManagementService) {}

  @Get()
  async list(@Query() query: unknown, @Res({ passthrough: true }) res: Response) {
    const parsed = await listUsersSchema.safeParseAsync(query);
    if (!parsed.success) {
      res.status(400);
      return { message: getZodError(parsed.error) };
    }
    return this.users.list(parsed.data.page, parsed.data.limit);
  }
}
