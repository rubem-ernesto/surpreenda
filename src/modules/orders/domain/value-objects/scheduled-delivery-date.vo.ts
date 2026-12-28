import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class ScheduledDeliveryDate {
  private constructor(
    private readonly isoDate: string,
    private readonly utcMidnightDate: Date,
  ) {}

  public static create(raw: string): ScheduledDeliveryDate {
    const trimmed = raw.trim();
    if (!ISO_DATE_REGEX.test(trimmed)) {
      throw new ValidationDomainException(
        'scheduledDeliveryDate must be in YYYY-MM-DD format.',
        'INVALID_SCHEDULED_DELIVERY_DATE',
      );
    }

    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
      throw new ValidationDomainException(
        `scheduledDeliveryDate (${trimmed}) is not a valid calendar date.`,
        'INVALID_SCHEDULED_DELIVERY_DATE',
      );
    }

    return new ScheduledDeliveryDate(trimmed, parsed);
  }

  public static fromDate(date: Date): ScheduledDeliveryDate {
    const iso = date.toISOString().slice(0, 10);
    return new ScheduledDeliveryDate(iso, new Date(`${iso}T00:00:00.000Z`));
  }

  public isBeforeDate(referenceNow: Date): boolean {
    const todayIso = referenceNow.toISOString().slice(0, 10);
    return this.isoDate < todayIso;
  }

  public toIsoDate(): string {
    return this.isoDate;
  }

  public toDate(): Date {
    return new Date(this.utcMidnightDate.getTime());
  }
}
