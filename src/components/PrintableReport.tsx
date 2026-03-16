import { useMemo } from 'react';
import { FinanceEntry } from '@/types/finance';
import { getMonthTotals, expandEntries } from '@/lib/finance-utils';

interface Props {
  entries: FinanceEntry[];
  selectedMonth: string; // YYYY-MM
  mode?: 'monthly' | 'general';
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  return `${months[m - 1]} ${y}`;
}

export function PrintableReport({ entries, selectedMonth, mode = 'monthly' }: Props) {
  const isGeneral = mode === 'general';

  const totals = useMemo(() => {
    if (isGeneral) {
      let income = 0;
      let expense = 0;
      for (const entry of entries) {
        if (entry.type === 'income') income += entry.totalAmount;
        else expense += entry.totalAmount;
      }
      return { income, expense, net: income - expense };
    }
    return getMonthTotals(entries, selectedMonth);
  }, [entries, selectedMonth, isGeneral]);

  const rows = useMemo(() => {
    if (isGeneral) {
      // Ordenar por data
      return entries.map(entry => ({
        entry,
        installmentIndex: 0,
        monthDate: '',
        monthlyAmount: entry.totalAmount
      })).sort((a, b) => a.entry.date.localeCompare(b.entry.date));
    }
    return expandEntries(entries, selectedMonth);
  }, [entries, selectedMonth, isGeneral]);

  const { income, expense, net } = totals;

  return (
    <div className="hidden print:block p-8 bg-white text-black font-sans w-full">
      <div className="border-b-2 border-primary pb-4 mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Relatório Financeiro</h1>
          <p className="text-sm text-gray-600">
            {isGeneral ? 'Relatório Geral (Todos os Lançamentos)' : formatMonthLabel(selectedMonth)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Impresso em {new Date().toLocaleDateString('pt-BR')}</p>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="border p-4 rounded-md">
          <div className="text-xs font-semibold text-gray-500 uppercase">Total Receitas</div>
          <div className="text-lg font-bold text-green-600">{formatCurrency(income)}</div>
        </div>
        <div className="border p-4 rounded-md">
          <div className="text-xs font-semibold text-gray-500 uppercase">Total Despesas</div>
          <div className="text-lg font-bold text-red-600">{formatCurrency(expense)}</div>
        </div>
        <div className="border p-4 rounded-md bg-gray-50">
          <div className="text-xs font-semibold text-gray-500 uppercase">Resultado</div>
          <div className={`text-lg font-bold ${net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(net)}
          </div>
        </div>
      </div>

      {/* Tabela de Lançamentos */}
      <h2 className="text-sm font-bold mb-3">Lançamentos Detalhados</h2>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-gray-100 border-b border-gray-300">
            <th className="px-3 py-2 text-left font-semibold">Data</th>
            <th className="px-3 py-2 text-left font-semibold">Descrição</th>
            <th className="px-3 py-2 text-left font-semibold">Tipo</th>
            <th className="px-3 py-2 text-right font-semibold">Valor Total</th>
            <th className="px-3 py-2 text-center font-semibold">Parcela</th>
            {!isGeneral && <th className="px-3 py-2 text-right font-semibold">Valor/Mês</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const { entry, installmentIndex, monthlyAmount } = row;
            const isInstallment = entry.installments > 1;
            const parcLabel = isInstallment ? `${installmentIndex + 1}/${entry.installments}` : 'À vista';

            return (
              <tr key={`${entry.id}-${index}`} className="border-b border-gray-200">
                <td className="px-3 py-2">{entry.date.split('-').reverse().join('/')}</td>
                <td className="px-3 py-2">{entry.description}</td>
                <td className={`px-3 py-2 font-medium ${entry.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {entry.type === 'income' ? 'Receita' : 'Despesa'}
                </td>
                <td className="px-3 py-2 text-right">{formatCurrency(entry.totalAmount)}</td>
                <td className="px-3 py-2 text-center">
                  {isGeneral && isInstallment ? `${entry.installments}x` : parcLabel}
                </td>
                {!isGeneral && (
                  <td className={`px-3 py-2 text-right font-semibold ${entry.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(monthlyAmount)}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {rows.length === 0 && (
        <div className="text-center py-8 text-gray-500 text-sm">
          Nenhum lançamento registrado.
        </div>
      )}
    </div>
  );
}

