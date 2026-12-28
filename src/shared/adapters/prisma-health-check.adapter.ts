import { Injectable } from '@nestjs/common';
import { HealthCheckPort } from '../application/ports/health-check.port';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaHealthCheckAdapter implements HealthCheckPort {
  constructor(private readonly prisma: PrismaService) {}

  public async isDatabaseHealthy(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
