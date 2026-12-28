export const ORDER_SETTINGS_REPOSITORY_PORT = Symbol('ORDER_SETTINGS_REPOSITORY_PORT');

export const DEFAULT_ORDER_DAY_LIMIT = 5;

export interface OrderSettingsState {
  dailyOrderLimit: number;
  updatedByAdminId: string | null;
  updatedAt: Date | null;
}

export interface OrderSettingsRepositoryPort {
  getSettings(): Promise<OrderSettingsState>;
  updateDailyOrderLimit(params: {
    dailyOrderLimit: number;
    adminId: string;
    now: Date;
  }): Promise<OrderSettingsState>;
}
