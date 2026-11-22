import { Module } from '@nestjs/common';

import { AdminAuthController } from './modules/admin-auth/admin-auth.controller';
import { AdminAuthGuard } from './modules/admin-auth/admin-auth.guard';
import { AdminAuthService } from './modules/admin-auth/admin-auth.service';
import { HealthController } from './modules/health/health.controller';
import { UserAuthController } from './modules/user-auth/user-auth.controller';
import { UserAuthGuard } from './modules/user-auth/user-auth.guard';
import { UserAuthService } from './modules/user-auth/user-auth.service';
import { UserManagementController } from './modules/user-management/user-management.controller';
import { UserManagementService } from './modules/user-management/user-management.service';

@Module({
  controllers: [
    HealthController,
    UserAuthController,
    AdminAuthController,
    UserManagementController,
  ],
  providers: [
    UserAuthService,
    AdminAuthService,
    UserAuthGuard,
    AdminAuthGuard,
    UserManagementService,
  ],
})
export class AppModule {}
