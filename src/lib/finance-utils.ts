import { FinanceEntry } from '@/types/finance';

export interface ExpandedRow {
  entry: FinanceEntry;
  installmentIndex: number; // 0-based
  monthDate: string; // YYYY-MM
  monthlyAmount: number;
}

/** Expanse installments of entries for a specific month */
export function expandEntries(entries: FinanceEntry[], filterMonth: string): ExpandedRow[] {
  const rows: ExpandedRow[] = [];
  for (const entry of entries) {
    const monthlyAmount = entry.totalAmount / (entry.installments || 1);
    const startDate = new Date(entry.date + 'T00:00:00');
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth(); // 0-based

    for (let i = 0; i < entry.installments; i++) {
      const d = new Date(startYear, startMonth + i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (ym === filterMonth) {
        rows.push({ entry, installmentIndex: i, monthDate: ym, monthlyAmount });
      }
    }
  }
  return rows.sort((a, b) => a.entry.date.localeCompare(b.entry.date));
}

/** Get totals for a specific month */
export function getMonthTotals(entries: FinanceEntry[], month: string) {
  const rows = expandEntries(entries, month);
  let income = 0;
  let expense = 0;

  for (const row of rows) {
    if (row.entry.type === 'income') income += row.monthlyAmount;
    else expense += row.monthlyAmount;
  }

  return { income, expense, net: income - expense };
}

/** Get daily aggregates for the chart in a month */
export function getDailyData(entries: FinanceEntry[], month: string) {
  const rows = expandEntries(entries, month);
  const dailyMap: { [key: string]: { date: string; income: number; expense: number } } = {};

  // Initialize all days of the month to 0 so the chart doesn't look empty
  const [year, m] = month.split('-').map(Number);
  const daysInMonth = new Date(year, m, 0).getDate();
  
  for (let i = 1; i <= daysInMonth; i++) {
    const dayStr = String(i).padStart(2, '0');
    const fullDate = `${dayStr}`; // Just "01", "02", etc. for horizontal axis
    dailyMap[fullDate] = { date: fullDate, income: 0, expense: 0 };
  }

  for (const row of rows) {
    const day = row.entry.date.split('-')[2]; // Extract "DD" from "YYYY-MM-DD"
    if (day && dailyMap[day]) {
      if (row.entry.type === 'income') {
        dailyMap[day].income += row.monthlyAmount;
      } else {
        dailyMap[day].expense += row.monthlyAmount;
      }
    }
  }

  let cumulative = 0;
  return Object.values(dailyMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(day => {
      cumulative += day.income - day.expense;
      return { 
        ...day, 
        expense: -day.expense, // Negativo para o gráfico (gasto em baixo)
        balance: cumulative 
      };
    });
}


/** Get monthly aggregated data for the general view */
export function getMonthlyData(entries: FinanceEntry[]) {
  const monthlyMap: { [key: string]: { month: string; income: number; expense: number; balance: number } } = {};

  // Para modo Geral, expandimos todos os meses de todos os lançamentos
  for (const entry of entries) {
    const monthlyAmount = entry.totalAmount / (entry.installments || 1);
    const startDate = new Date(entry.date + 'T00:00:00');
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth();

    for (let i = 0; i < entry.installments; i++) {
      const d = new Date(startYear, startMonth + i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyMap[ym]) {
        monthlyMap[ym] = { month: ym, income: 0, expense: 0, balance: 0 };
      }

      if (entry.type === 'income') {
        monthlyMap[ym].income += monthlyAmount;
      } else {
        // Guardamos o valor positivo no cálculo de acumulação
        monthlyMap[ym].expense += monthlyAmount;
      }
    }
  }

  let cumulative = 0;
  return Object.values(monthlyMap)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(m => {
      cumulative += m.income - m.expense;
      return {
        ...m,
        // Converter para negativo após acumular, para o gráfico
        expense: -m.expense,
        balance: cumulative
      };
    });
}
