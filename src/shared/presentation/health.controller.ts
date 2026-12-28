import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  HEALTH_CHECK_PORT,
  HealthCheckPort,
} from '../application/ports/health-check.port';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(HEALTH_CHECK_PORT)
    private readonly healthCheck: HealthCheckPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API and PostgreSQL database readiness' })
  public async check(): Promise<{ status: string; database: string }> {
    const dbHealthy = await this.healthCheck.isDatabaseHealthy();
    if (!dbHealthy) {
      throw new ServiceUnavailableException({
        status: 'unhealthy',
        database: 'down',
      });
    }
    return {
      status: 'ok',
      database: 'up',
    };
  }
}
