export type Priority = 'high' | 'medium' | 'low';
export type Status = 'pending' | 'completed' | 'overdue';
export const COLOR_THEMES = [
  'forest',
  'ocean',
  'violet',
  'rose',
  'amber',
  'slate',
] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number];
export interface Category {
  id: string;
  name: string;
  color: string;
}
export interface Obligation {
  id: string;
  title: string;
  categoryId: string;
  dueDay: number;
  amount?: number;
  currency?: string;
  priority: Priority;
  frequency: 'monthly';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  /** First eligible month: year * 12 + zero-based month. Optional for legacy records. */
  startMonth?: number;
}
export type ObligationInput = Pick<
  Obligation,
  'title' | 'categoryId' | 'dueDay' | 'amount' | 'currency' | 'priority'
>;
export interface ObligationStatus {
  id: string;
  obligationId: string;
  year: number;
  month: number;
  status: Status;
  completedAt?: Date;
  notes?: string;
  /** Actual amount for this occurrence: positive expense, negative income. */
  amount?: number;
  currency?: string;
}
export type CompletionAmount = Pick<ObligationStatus, 'amount' | 'currency'>;
export interface UserSettings {
  id: 'default';
  theme: 'light' | 'dark' | 'system';
  colorTheme: ColorTheme;
  reminderDaysBefore: number;
  notificationsEnabled: boolean;
  currencySymbol: string;
}
