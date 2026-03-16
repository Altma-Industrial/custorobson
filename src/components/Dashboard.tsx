import { useMemo, useState } from 'react';
import { FinanceEntry } from '@/types/finance';
import { getMonthTotals, getDailyData, getMonthlyData } from '@/lib/finance-utils';
import { ResponsiveContainer, PieChart, Pie, Cell, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { ArrowUpCircle, ArrowDownCircle, ArrowRightCircle } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Props {
  entries: FinanceEntry[];
  selectedMonth: string; // YYYY-MM
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatMonthLabelCompact(ym: string) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  return `${m}/${y.slice(2)}`;
}

export function Dashboard({ entries, selectedMonth }: Props) {
  const [viewMode, setViewMode] = useState<'monthly' | 'general'>('monthly');

  const monthlyTotals = useMemo(() => getMonthTotals(entries, selectedMonth), [entries, selectedMonth]);
  const generalTotals = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const e of entries) {
      if (e.type === 'income') inc += e.totalAmount;
      else exp += e.totalAmount;
    }
    return { income: inc, expense: exp, net: inc - exp };
  }, [entries]);

  const dailyData = useMemo(() => getDailyData(entries, selectedMonth), [entries, selectedMonth]);
  const monthlyData = useMemo(() => getMonthlyData(entries), [entries]);

  const { income, expense, net } = viewMode === 'monthly' ? monthlyTotals : generalTotals;
  const chartData = viewMode === 'monthly' ? dailyData : monthlyData;

  const pieData = [
    { name: 'Receitas', value: income, color: 'hsl(var(--success, 142 71% 45%))' },
    { name: 'Despesas', value: Math.abs(expense), color: 'hsl(var(--destructive, 0 84% 60%))' },
  ].filter(d => d.value > 0);

  const expenseRatio = income > 0 ? (Math.abs(expense) / income) * 100 : expense > 0 ? 100 : 0;

  return (
    <div className="space-y-4">
      {/* Opções de Visualização */}
      <div className="flex justify-between items-center bg-card border border-border px-4 py-2">
        <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">Dashboard</h2>
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'monthly' | 'general')} className="w-[160px]">
          <TabsList className="grid grid-cols-2 h-7 p-0.5">
            <TabsTrigger value="monthly" className="text-[11px] h-6">Mês</TabsTrigger>
            <TabsTrigger value="general" className="text-[11px] h-6">Geral</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card p-4 border border-border flex items-center gap-4">
          <div className="p-2 bg-success/10 rounded-full text-success">
            <ArrowUpCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-muted-foreground uppercase">Receitas</div>
            <div className="text-xl font-bold text-success tabular-nums">
              {formatCurrency(income)}
            </div>
          </div>
        </div>

        <div className="bg-card p-4 border border-border flex items-center gap-4">
          <div className="p-2 bg-destructive/10 rounded-full text-destructive">
            <ArrowDownCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-muted-foreground uppercase">Despesas</div>
            <div className="text-xl font-bold text-destructive tabular-nums">
              {formatCurrency(Math.abs(expense))}
            </div>
          </div>
        </div>

        <div className="bg-card p-4 border border-border flex items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-full text-primary">
            <ArrowRightCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-muted-foreground uppercase">Resultado</div>
            <div className={`text-xl font-bold tabular-nums ${net >= 0 ? 'text-success' : 'text-destructive'}`}>
              {formatCurrency(net)}
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Gráfico de Proporção (Pie) */}
        <div className="bg-card border border-border p-4 flex flex-col items-center justify-center">
          <h3 className="text-sm font-semibold text-foreground mb-4">Proporção</h3>
          <div className="w-full h-[200px] flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <span className="text-xs text-muted-foreground">Sem dados para exibir</span>
            )}
          </div>
          {income > 0 && (
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Despesas representam {expenseRatio.toFixed(1)}% das receitas.
            </p>
          )}
        </div>

        {/* Gráfico de Evolução (Composed) */}
        <div className="bg-card border border-border p-4 md:col-span-2">
          <h3 className="text-sm font-semibold text-foreground mb-4">
            {viewMode === 'monthly' ? 'Fluxo de Caixa Diário' : 'Fluxo de Caixa Mensal'}
          </h3>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis 
                  dataKey={viewMode === 'monthly' ? 'date' : 'month'} 
                  tick={{ fontSize: 10 }} 
                  tickFormatter={viewMode === 'monthly' ? undefined : formatMonthLabelCompact}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value: number) => formatCurrency(Math.abs(value))} />
                <Legend iconType="circle" />
                <Bar dataKey="income" name="Receitas" fill="hsl(var(--success, 142 71% 45%))" radius={[2, 2, 0, 0]} stackId="a" />
                <Bar dataKey="expense" name="Despesas" fill="hsl(var(--destructive, 0 84% 60%))" radius={[0, 0, 2, 2]} stackId="a" />
                <Line type="monotone" dataKey="balance" name="Saldo Acumulado" stroke="hsl(var(--primary, 221 83% 53%))" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}


