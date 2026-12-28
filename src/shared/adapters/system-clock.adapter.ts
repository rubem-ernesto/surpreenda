import { Injectable } from '@nestjs/common';
import { ClockPort } from '../application/ports/clock.port';

@Injectable()
export class SystemClockAdapter implements ClockPort {
  public now(): Date {
    return new Date();
  }
}
