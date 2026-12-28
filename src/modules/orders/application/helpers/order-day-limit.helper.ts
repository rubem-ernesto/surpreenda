import { ConflictDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ScheduledDeliveryDate } from '../../domain/value-objects/scheduled-delivery-date.vo';
import { OrderRepositoryPort } from '../ports/order-repository.port';
import { OrderSettingsRepositoryPort } from '../ports/order-settings-repository.port';

export async function assertOrderDaySlotAvailable(params: {
  scheduledDate: ScheduledDeliveryDate;
  orderRepository: OrderRepositoryPort;
  orderSettingsRepository: OrderSettingsRepositoryPort;
}): Promise<void> {
  const targetDate = params.scheduledDate.toDate();
  await params.orderRepository.lockScheduledDate(targetDate);

  const [settings, activeOrdersCount] = await Promise.all([
    params.orderSettingsRepository.getSettings(),
    params.orderRepository.countActiveOrdersForDate(targetDate),
  ]);

  if (activeOrdersCount >= settings.dailyOrderLimit) {
    throw new ConflictDomainException(
      `Daily order limit (${settings.dailyOrderLimit}) has already been reached for ${params.scheduledDate.toIsoDate()}.`,
      'ORDER_DAY_LIMIT_REACHED',
    );
  }
}
