import { Cart } from '../../domain/entities/cart.entity';

export const CART_REPOSITORY_PORT = Symbol('CART_REPOSITORY_PORT');

export interface CartRepositoryPort {
  findByUserId(userId: string): Promise<Cart | null>;
  save(cart: Cart): Promise<void>;
}
