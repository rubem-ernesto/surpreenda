export const TRANSACTION_MANAGER_PORT = Symbol('TRANSACTION_MANAGER_PORT');

export interface TransactionManagerPort {
  run<T>(work: () => Promise<T>): Promise<T>;
}
