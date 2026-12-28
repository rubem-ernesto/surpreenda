import { Recipient } from '../../domain/entities/recipient.entity';

export interface RecipientOutput {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  addressLine: string;
  municipality: string;
  province: string;
  deliveryNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toRecipientOutput(recipient: Recipient): RecipientOutput {
  return {
    id: recipient.id,
    userId: recipient.userId,
    fullName: recipient.fullName,
    phone: recipient.phone,
    addressLine: recipient.addressLine,
    municipality: recipient.municipality,
    province: recipient.province,
    deliveryNotes: recipient.deliveryNotes,
    createdAt: recipient.createdAt,
    updatedAt: recipient.updatedAt,
  };
}
