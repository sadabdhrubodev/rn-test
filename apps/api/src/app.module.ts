import { Module } from '@nestjs/common';

import { AdminAuthController } from './modules/admin-auth/admin-auth.controller';
import { AdminAuthGuard } from './modules/admin-auth/admin-auth.guard';
import { AdminAuthService } from './modules/admin-auth/admin-auth.service';
import { HealthController } from './modules/health/health.controller';
import { UserAuthController } from './modules/user-auth/user-auth.controller';
import { UserAuthGuard } from './modules/user-auth/user-auth.guard';
import { UserAuthService } from './modules/user-auth/user-auth.service';

@Module({
  controllers: [HealthController, UserAuthController, AdminAuthController],
  providers: [UserAuthService, AdminAuthService, UserAuthGuard, AdminAuthGuard],
})
export class AppModule {}
