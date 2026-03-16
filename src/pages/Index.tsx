import { useState } from 'react';
import { SpreadsheetTable } from '@/components/SpreadsheetTable';
import { Dashboard } from '@/components/Dashboard';
import { PrintableReport } from '@/components/PrintableReport';
import { useFinanceStore } from '@/hooks/useFinanceStore';
import { Printer, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const Index = () => {
  const { entries, addEntry, updateEntry, deleteEntry } = useFinanceStore();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [printMode, setPrintMode] = useState<'monthly' | 'general'>('monthly');

  const handlePrint = (mode: 'monthly' | 'general') => {
    setPrintMode(mode);
    // Pequeno atraso para garantir que o React re-renderize o PrintableReport com o modo correto
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <>
      {/* Conteúdo visível na tela (oculto na impressão) */}
      <div className="min-h-screen bg-background print:hidden space-y-4 pb-8">
        {/* Header */}
        <div className="border-b border-border bg-card px-4 py-2.5 flex items-center justify-between sticky top-0 z-10">
          <h1 className="text-sm font-semibold text-foreground tracking-tight">
            Controle de Custos
          </h1>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1">
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir
                  <ChevronDown className="w-3.5 h-3.5 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[150px]">
                <DropdownMenuItem onClick={() => handlePrint('monthly')}>
                  Mês Atual
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePrint('general')}>
                  Geral (Todos)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <span className="text-xs text-muted-foreground">
              {entries.length} lançamento{entries.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Dashboard */}
        <div className="px-4">
          <Dashboard entries={entries} selectedMonth={selectedMonth} />
        </div>

        {/* Tabela */}
        <div className="px-4">
          <SpreadsheetTable
            entries={entries}
            onAdd={addEntry}
            onUpdate={updateEntry}
            onDelete={deleteEntry}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
          />
        </div>
      </div>

      {/* Relatório de Impressão (Apenas para @media print) */}
      <PrintableReport entries={entries} selectedMonth={selectedMonth} mode={printMode} />
    </>
  );
};

export default Index;


