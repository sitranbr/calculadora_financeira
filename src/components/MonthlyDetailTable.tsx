import React, { useState } from 'react';
import { MonthlyDataPoint } from '../types';
import { Card } from './ui/Card';
import { Table, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  data: MonthlyDataPoint[];
}

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function MonthlyDetailTable({ data }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card className="overflow-hidden border-blue-100">
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2 text-blue-800">
          <Table className="w-5 h-5" />
          <h3 className="font-bold text-lg">Rendimento Mês a Mês</h3>
        </div>
        <button 
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          {isOpen ? 'Ocultar Tabela' : 'Mostrar Tabela'}
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isOpen && (
        <div className="mt-6 animate-in fade-in slide-in-from-top-4 duration-300">
          <p className="text-sm text-slate-500 mb-4">
            Detalhamento da evolução patrimonial mensal considerando aportes e rendimentos compostos.
          </p>
          
          <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-[500px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-700 font-semibold sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 border-b border-slate-200">Mês</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Aporte</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Rendimento</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Rentab. Real</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Saldo Total</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Total Investido</th>
                  <th className="px-4 py-3 border-b border-slate-200 text-right">Ganho Acumulado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((row) => (
                  <tr key={row.month} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {row.month === 0 ? 'Inicial' : `Mês ${row.month}`}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {row.month === 0 
                        ? formatCurrency(row.invested) 
                        : formatCurrency(row.monthlyContribution)
                      }
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-600">
                      {row.monthlyEarnings > 0 ? '+' : ''}{formatCurrency(row.monthlyEarnings)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-blue-600">
                      {row.month === 0 ? '-' : `${(row.realMonthlyRate * 100).toFixed(2)}%`}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">
                      {formatCurrency(row.balance)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatCurrency(row.invested)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-700">
                      {formatCurrency(row.earnings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}
