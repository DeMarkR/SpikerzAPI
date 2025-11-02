import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { RateLimitService } from 'src/services/rate-limit.service';
import { RateLimitGateway } from 'src/gateways/rate-limit.gateway';
import { RateLimitInterceptor } from 'src/interceptors/rate-limit.interceptor';
import { RateLimitAdminController } from 'src/controllers/rate-limit.controller';
import { UsersController } from 'src/controllers/users.controller';
import { AnalyticsController } from 'src/controllers/analytics.controller';
import { TestController } from 'src/controllers/test.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV}`, '.env'],
    }),
  ],
  controllers: [
    RateLimitAdminController,
    UsersController,
    AnalyticsController,
    TestController,
  ],
  providers: [
    RateLimitService,
    RateLimitGateway,
    { provide: APP_INTERCEPTOR, useClass: RateLimitInterceptor },
  ],
})
export class AppModule {}
