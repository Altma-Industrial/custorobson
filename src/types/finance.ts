export type EntryType = 'income' | 'expense';

export interface FinanceEntry {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  type: EntryType;
  totalAmount: number;
  installments: number; // 1 = à vista
}
