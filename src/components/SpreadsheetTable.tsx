import { useState, useRef, useEffect, useMemo } from 'react';
import { FinanceEntry, EntryType } from '@/types/finance';
import { Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  entries: FinanceEntry[];
  onAdd: (entry: Omit<FinanceEntry, 'id'>) => void;
  onUpdate: (id: string, updates: Partial<Omit<FinanceEntry, 'id'>>) => void;
  onDelete: (id: string) => void;
  selectedMonth: string; // YYYY-MM
  onMonthChange: (month: string) => void;
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${months[m - 1]} ${y}`;
}

function addMonths(ym: string, offset: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

interface ExpandedRow {
  entry: FinanceEntry;
  installmentIndex: number; // 0-based
  monthDate: string; // YYYY-MM
  monthlyAmount: number;
}

function expandEntries(entries: FinanceEntry[], filterMonth: string): ExpandedRow[] {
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

function EditableCell({
  value,
  onSave,
  type = 'text',
  className = '',
  formatter,
}: {
  value: string;
  onSave: (val: string) => void;
  type?: string;
  className?: string;
  formatter?: (val: string) => string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);
  useEffect(() => { setDraft(value); }, [value]);

  if (!editing) {
    return (
      <div
        className={`cursor-text px-2 py-1.5 min-h-[32px] flex items-center hover:bg-accent/50 ${className}`}
        onClick={() => setEditing(true)}
      >
        {formatter ? formatter(value) : (value || <span className="text-muted-foreground italic">—</span>)}
      </div>
    );
  }

  return (
    <input
      ref={inputRef}
      type={type}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => { setEditing(false); if (draft !== value) onSave(draft); }}
      onKeyDown={e => {
        if (e.key === 'Enter') { setEditing(false); if (draft !== value) onSave(draft); }
        if (e.key === 'Escape') { setEditing(false); setDraft(value); }
      }}
      className={`w-full px-2 py-1 border-2 border-primary outline-none bg-card text-foreground ${className}`}
    />
  );
}

export function SpreadsheetTable({ entries, onAdd, onUpdate, onDelete, selectedMonth, onMonthChange }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const rows = useMemo(() => expandEntries(entries, selectedMonth), [entries, selectedMonth]);

  const handleAddRow = (type: EntryType) => {
    const [y, m] = selectedMonth.split('-');
    onAdd({
      date: `${y}-${m}-01`,
      description: '',
      type,
      totalAmount: 0,
      installments: 1,
    });
  };

  return (
    <div className="border border-border bg-card overflow-x-auto">
      {/* Month navigator */}
      <div className="flex items-center justify-center gap-4 bg-muted px-4 py-3 border-b border-border">
        <button
          onClick={() => onMonthChange(addMonths(selectedMonth, -1))}
          className="p-2 hover:bg-accent rounded-md border border-border bg-card"
        >
          <ChevronLeft className="w-5 h-5 text-foreground" />
        </button>
        <span className="text-base font-bold text-foreground min-w-[140px] text-center">
          {formatMonthLabel(selectedMonth)}
        </span>
        <button
          onClick={() => onMonthChange(addMonths(selectedMonth, 1))}
          className="p-2 hover:bg-accent rounded-md border border-border bg-card"
        >
          <ChevronRight className="w-5 h-5 text-foreground" />
        </button>
      </div>

      {/* Header */}
      <div className="hidden md:grid grid-cols-[100px_1fr_90px_140px_80px_140px_40px] bg-muted border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        <div className="px-2 py-2 border-r border-border">Data</div>
        <div className="px-2 py-2 border-r border-border">Descrição</div>
        <div className="px-2 py-2 border-r border-border">Tipo</div>
        <div className="px-2 py-2 border-r border-border text-right">Valor Total</div>
        <div className="px-2 py-2 border-r border-border text-center">Parcela</div>
        <div className="px-2 py-2 border-r border-border text-right">Valor/Mês</div>
        <div className="px-2 py-2"></div>
      </div>

      {/* Rows */}
      <div className="flex flex-col">
        {rows.map(row => {
          const { entry, installmentIndex, monthlyAmount } = row;
          const isInstallment = entry.installments > 1;
          const parcLabel = isInstallment
            ? `${installmentIndex + 1}/${entry.installments}`
            : 'À vista';

          return (
            <div 
              key={`${entry.id}-${installmentIndex}`} 
              className="border border-border/60 md:border-0 md:border-b bg-card md:bg-transparent rounded-lg md:rounded-none shadow-sm md:shadow-none mb-2 md:mb-0 mx-2 md:mx-0 mt-2 md:mt-0"
            >

              {/* Desktop Row */}
              <div
                className={`hidden md:grid grid-cols-[100px_1fr_90px_140px_80px_140px_40px] text-sm hover:bg-accent/30 group ${
                  isInstallment ? 'bg-accent/10' : ''
                }`}
              >
                <div className="border-r border-border">
                  <EditableCell
                    value={entry.date}
                    type="date"
                    onSave={val => onUpdate(entry.id, { date: val })}
                  />
                </div>
                <div className="border-r border-border flex items-center">
                  <EditableCell
                    value={entry.description}
                    onSave={val => onUpdate(entry.id, { description: val })}
                    className="flex-1"
                  />
                  {isInstallment && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 mr-1 rounded bg-primary text-primary-foreground whitespace-nowrap">
                      {parcLabel}
                    </span>
                  )}
                </div>
                <div className="border-r border-border">
                  <select
                    value={entry.type}
                    onChange={e => onUpdate(entry.id, { type: e.target.value as EntryType })}
                    className={`w-full px-2 py-1.5 bg-transparent cursor-pointer text-sm font-medium ${
                      entry.type === 'income' ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    <option value="income">Receita</option>
                    <option value="expense">Despesa</option>
                  </select>
                </div>
                <div className="border-r border-border">
                  <EditableCell
                    value={entry.totalAmount.toString()}
                    type="number"
                    className="text-right tabular-nums font-medium"
                    formatter={(val) => formatCurrency(parseFloat(val) || 0)}
                    onSave={val => {
                      const num = parseFloat(val);
                      if (!isNaN(num)) onUpdate(entry.id, { totalAmount: num });
                    }}
                  />
                </div>
                <div className="border-r border-border">
                  <EditableCell
                    value={entry.installments.toString()}
                    type="number"
                    className="text-center tabular-nums"
                    onSave={val => {
                      const num = parseInt(val);
                      if (!isNaN(num) && num >= 1) onUpdate(entry.id, { installments: num });
                    }}
                  />
                </div>
                <div className="border-r border-border px-2 py-1.5 text-right tabular-nums font-medium">
                  <span className={entry.type === 'income' ? 'text-success' : 'text-destructive'}>
                    {formatCurrency(monthlyAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-center">
                  <button
                    onClick={() => onDelete(entry.id)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity p-1"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Mobile Card */}
              <div className="md:hidden p-3 flex flex-col gap-2 hover:bg-accent/30">
                <div className="flex justify-between items-center text-xs text-muted-foreground border-b border-border/40 pb-1">
                  <span>{entry.date.split('-').reverse().join('/')}</span>
                  <span className={`font-semibold ${entry.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                    {entry.type === 'income' ? 'Receita' : 'Despesa'}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-foreground">
                    {entry.description || <span className="text-muted-foreground italic">Sem descrição</span>}
                  </span>
                  <span className="text-[11px] text-muted-foreground mt-0.5">
                    {isInstallment ? `Parcelado (${parcLabel})` : 'À vista'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/40 mt-1 text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase block">Total</span>
                    <span className="font-medium">{formatCurrency(entry.totalAmount)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-muted-foreground uppercase block">Este Mês</span>
                    <span className={`font-bold ${entry.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                      {formatCurrency(monthlyAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>


      {rows.length === 0 && (
        <div className="px-4 py-8 text-center text-muted-foreground text-sm">
          Nenhum lançamento neste mês.
        </div>
      )}

      {/* Add buttons */}
      <div className="hidden md:flex border-t border-border">
        <button
          onClick={() => handleAddRow('income')}
          className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-success hover:bg-accent/50 border-r border-border"
        >
          <Plus className="w-3.5 h-3.5" /> Receita
        </button>
        <button
          onClick={() => handleAddRow('expense')}
          className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-destructive hover:bg-accent/50"
        >
          <Plus className="w-3.5 h-3.5" /> Despesa
        </button>
      </div>
    </div>
  );
}
