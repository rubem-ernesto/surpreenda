import { Inject, Injectable } from '@nestjs/common';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { ScheduledDeliveryDate } from '../../domain/value-objects/scheduled-delivery-date.vo';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';
import {
  ORDER_SETTINGS_REPOSITORY_PORT,
  OrderSettingsRepositoryPort,
} from '../ports/order-settings-repository.port';

export interface OrderDayAvailabilityOutput {
  date: string;
  bookedCount: number;
  remainingSlots: number;
  isAvailable: boolean;
}

export interface OrderAvailabilityOutput {
  dailyOrderLimit: number;
  days: OrderDayAvailabilityOutput[];
}

const MAX_AVAILABILITY_RANGE_DAYS = 60;
const MS_PER_DAY = 86_400_000;

@Injectable()
export class GetOrderAvailabilityUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(ORDER_SETTINGS_REPOSITORY_PORT)
    private readonly orderSettingsRepository: OrderSettingsRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(query: {
    date?: string;
    from?: string;
    to?: string;
  }): Promise<OrderAvailabilityOutput> {
    const now = this.clock.now();
    const todayIso = now.toISOString().slice(0, 10);

    let startDate: ScheduledDeliveryDate;
    let endDate: ScheduledDeliveryDate;

    if (query.date) {
      startDate = ScheduledDeliveryDate.create(query.date);
      endDate = startDate;
    } else if (query.from || query.to) {
      startDate = ScheduledDeliveryDate.create(query.from ?? todayIso);
      endDate = ScheduledDeliveryDate.create(query.to ?? query.from ?? todayIso);
    } else {
      startDate = ScheduledDeliveryDate.create(todayIso);
      endDate = startDate;
    }

    const startMs = startDate.toDate().getTime();
    const endMs = endDate.toDate().getTime();
    if (endMs < startMs) {
      throw new ValidationDomainException(
        'The "to" date cannot be earlier than the "from" date.',
        'INVALID_DATE_RANGE',
      );
    }

    const totalDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
    if (totalDays > MAX_AVAILABILITY_RANGE_DAYS) {
      throw new ValidationDomainException(
        `Availability range cannot exceed ${MAX_AVAILABILITY_RANGE_DAYS} days.`,
        'AVAILABILITY_RANGE_TOO_LARGE',
      );
    }

    const [settings, bookedByDate] = await Promise.all([
      this.orderSettingsRepository.getSettings(),
      this.orderRepository.countActiveOrdersByDateRange(
        startDate.toDate(),
        endDate.toDate(),
      ),
    ]);

    const days: OrderDayAvailabilityOutput[] = [];
    for (let i = 0; i < totalDays; i += 1) {
      const current = new Date(startMs + i * MS_PER_DAY);
      const isoDate = current.toISOString().slice(0, 10);
      const bookedCount = bookedByDate.get(isoDate) ?? 0;
      const remainingSlots = Math.max(0, settings.dailyOrderLimit - bookedCount);
      const isPast = isoDate < todayIso;

      days.push({
        date: isoDate,
        bookedCount,
        remainingSlots: isPast ? 0 : remainingSlots,
        isAvailable: !isPast && remainingSlots > 0,
      });
    }

    return {
      dailyOrderLimit: settings.dailyOrderLimit,
      days,
    };
  }
}
