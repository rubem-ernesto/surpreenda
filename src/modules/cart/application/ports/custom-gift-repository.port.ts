import { CustomGift } from '../../domain/entities/custom-gift.entity';

export const CUSTOM_GIFT_REPOSITORY_PORT = Symbol('CUSTOM_GIFT_REPOSITORY_PORT');

export interface CustomGiftRepositoryPort {
  save(customGift: CustomGift): Promise<void>;
  findById(id: string): Promise<CustomGift | null>;
  findByIds(ids: string[]): Promise<CustomGift[]>;
  deleteByIds(ids: string[]): Promise<void>;
}
