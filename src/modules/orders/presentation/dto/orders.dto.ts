import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import {
  DeliveryStatus,
  OrderStatus,
  PaymentStatus,
} from '../../domain/entities/order.entity';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class CreateOrderDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  recipientId!: string;

  @ApiPropertyOptional({
    example: '2026-12-15',
    description:
      'Scheduled delivery date (YYYY-MM-DD). Defaults to current UTC date if omitted.',
  })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, {
    message: 'scheduledDeliveryDate must be in YYYY-MM-DD format.',
  })
  scheduledDeliveryDate?: string;

  @ApiPropertyOptional({
    example: 'Transferência Bancária / Multicaixa Express',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  paymentMethodDescription?: string;
}

export class OrderAvailabilityQueryDto {
  @ApiPropertyOptional({ example: '2026-12-15', description: 'Single date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'date must be in YYYY-MM-DD format.' })
  date?: string;

  @ApiPropertyOptional({ example: '2026-12-10', description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'from must be in YYYY-MM-DD format.' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-20', description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'to must be in YYYY-MM-DD format.' })
  to?: string;
}

export class UpdateOrderDayLimitDto {
  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 1000,
    description: 'Maximum number of active orders allowed per scheduled delivery day',
  })
  @IsInt()
  @Min(1)
  @Max(1000)
  dailyOrderLimit!: number;
}

export class AdminOrderQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ enum: DeliveryStatus })
  @IsOptional()
  @IsEnum(DeliveryStatus)
  deliveryStatus?: DeliveryStatus;

  @ApiPropertyOptional({ enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @ApiPropertyOptional({ example: '2026-12-15', description: 'Exact scheduled delivery date (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, {
    message: 'scheduledDeliveryDate must be in YYYY-MM-DD format.',
  })
  scheduledDeliveryDate?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Scheduled date range start (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'scheduledFrom must be in YYYY-MM-DD format.' })
  scheduledFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Scheduled date range end (YYYY-MM-DD)' })
  @IsOptional()
  @Matches(ISO_DATE_PATTERN, { message: 'scheduledTo must be in YYYY-MM-DD format.' })
  scheduledTo?: string;
}

export class UpdateOrderDeliveryStatusDto {
  @ApiProperty({ enum: DeliveryStatus, example: DeliveryStatus.DELIVERED })
  @IsEnum(DeliveryStatus)
  deliveryStatus!: DeliveryStatus;
}

export class UpdateOrderPaymentDto {
  @ApiProperty({ enum: [PaymentStatus.CONFIRMED, PaymentStatus.REJECTED] })
  @IsEnum([PaymentStatus.CONFIRMED, PaymentStatus.REJECTED])
  status!: PaymentStatus.CONFIRMED | PaymentStatus.REJECTED;

  @ApiPropertyOptional({ example: 'MCX-987654321', maxLength: 120, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalReference?: string | null;

  @ApiPropertyOptional({ example: 'Comprovativo validado.', maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}
