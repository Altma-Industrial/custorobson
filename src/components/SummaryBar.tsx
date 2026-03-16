import { FinanceEntry } from '@/types/finance';

interface Props {
  entries: FinanceEntry[];
  selectedMonth: string; // YYYY-MM
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Calculate totals for a specific month, expanding installments */
function getMonthTotals(entries: FinanceEntry[], month: string) {
  let income = 0;
  let expense = 0;

  for (const entry of entries) {
    const monthlyAmount = entry.totalAmount / (entry.installments || 1);
    const startDate = new Date(entry.date + 'T00:00:00');
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth();

    for (let i = 0; i < entry.installments; i++) {
      const d = new Date(startYear, startMonth + i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (ym === month) {
        if (entry.type === 'income') income += monthlyAmount;
        else expense += monthlyAmount;
      }
    }
  }

  return { income, expense, net: income - expense };
}

export function SummaryBar({ entries, selectedMonth }: Props) {
  const { income, expense, net } = getMonthTotals(entries, selectedMonth);

  return (
    <div className="grid grid-cols-3 gap-px bg-border border border-border">
      <div className="bg-card px-4 py-3">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Receitas</div>
        <div className="text-lg font-semibold text-success tabular-nums mt-0.5">
          {formatCurrency(income)}
        </div>
      </div>
      <div className="bg-card px-4 py-3">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Despesas</div>
        <div className="text-lg font-semibold text-destructive tabular-nums mt-0.5">
          {formatCurrency(expense)}
        </div>
      </div>
      <div className="bg-card px-4 py-3">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Resultado</div>
        <div className={`text-lg font-semibold tabular-nums mt-0.5 ${net >= 0 ? 'text-success' : 'text-destructive'}`}>
          {formatCurrency(net)}
        </div>
      </div>
    </div>
  );
}
