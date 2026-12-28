export const STORE_EXISTENCE_PORT = Symbol('STORE_EXISTENCE_PORT');
export interface StoreExistencePort {
  exists(id: string): Promise<boolean>;
}
