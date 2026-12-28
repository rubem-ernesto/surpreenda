import { Global, Module } from '@nestjs/common';
import { APP_CONFIG_PORT } from '../application/ports/app-config.port';
import { CLOCK_PORT } from '../application/ports/clock.port';
import { HEALTH_CHECK_PORT } from '../application/ports/health-check.port';
import { ID_GENERATOR_PORT } from '../application/ports/id-generator.port';
import { RATE_LIMITER_PORT } from '../application/ports/rate-limiter.port';
import { TRANSACTION_MANAGER_PORT } from '../application/ports/transaction-manager.port';
import { EnvAppConfigAdapter } from '../adapters/env-app-config.adapter';
import { InMemoryRateLimiterAdapter } from '../adapters/in-memory-rate-limiter.adapter';
import { PrismaHealthCheckAdapter } from '../adapters/prisma-health-check.adapter';
import { PrismaTransactionManagerAdapter } from '../adapters/prisma-transaction-manager.adapter';
import { SystemClockAdapter } from '../adapters/system-clock.adapter';
import { UuidGeneratorAdapter } from '../adapters/uuid-generator.adapter';
import { PrismaModule } from './prisma/prisma.module';
import { RateLimitGuard } from './rate-limit/rate-limit.guard';
import { HealthController } from '../presentation/health.controller';

@Global()
@Module({
  imports: [PrismaModule],
  controllers: [HealthController],
  providers: [
    { provide: APP_CONFIG_PORT, useClass: EnvAppConfigAdapter },
    { provide: CLOCK_PORT, useClass: SystemClockAdapter },
    { provide: ID_GENERATOR_PORT, useClass: UuidGeneratorAdapter },
    { provide: TRANSACTION_MANAGER_PORT, useClass: PrismaTransactionManagerAdapter },
    { provide: HEALTH_CHECK_PORT, useClass: PrismaHealthCheckAdapter },
    { provide: RATE_LIMITER_PORT, useClass: InMemoryRateLimiterAdapter },
    RateLimitGuard,
  ],
  exports: [
    APP_CONFIG_PORT,
    CLOCK_PORT,
    ID_GENERATOR_PORT,
    TRANSACTION_MANAGER_PORT,
    HEALTH_CHECK_PORT,
    RATE_LIMITER_PORT,
    RateLimitGuard,
  ],
})
export class SharedModule {}
