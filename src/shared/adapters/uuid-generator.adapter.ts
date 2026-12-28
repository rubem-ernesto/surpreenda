import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { IdGeneratorPort } from '../application/ports/id-generator.port';

@Injectable()
export class UuidGeneratorAdapter implements IdGeneratorPort {
  public generate(): string {
    return randomUUID();
  }
}
