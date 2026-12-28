import { Recipient } from '../../src/modules/customers/domain/entities/recipient.entity';

describe('Recipient phone', () => {
  const createRecipient = (phone: string) => Recipient.createNew({
    id: 'recipient',
    userId: 'user',
    fullName: 'Ruben Figueiredo',
    phone,
    addressLine: 'Avenida da liberdade',
    municipality: 'Luanda',
    province: 'Luanda',
    now: new Date(),
  });

  it('normalizes formatted numbers on creation and update', () => {
    const recipient = createRecipient('+244 921 804 250');
    expect(recipient.phone).toBe('+244921804250');
    recipient.update({ phone: '+244 (923) 000-000', now: new Date() });
    expect(recipient.phone).toBe('+244923000000');
  });

  it('rejects invalid numbers', () => {
    expect(() => createRecipient('+244 92')).toThrow();
    expect(() => createRecipient('923abc000000')).toThrow();
    expect(() => createRecipient('923+000000')).toThrow();
  });
});
