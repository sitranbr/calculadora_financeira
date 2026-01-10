import React, { useState } from 'react';
import { MonthlyDataPoint } from '../types';
import { Card } from './ui/Card';
import { CalendarRange, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  data: MonthlyDataPoint[];
}

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function AnnualSummaryTable({ data }: Props) {
  const [isOpen, setIsOpen] = useState(true);

  // Processar dados para pegar apenas o fechamento de cada ano (mês 12, 24, 36...)
  const annualData = data
    .filter(d => d.month > 0 && d.month % 12 === 0)
    .map(d => {
      const totalBalance = d.balance;
      const totalInvested = d.accumulatedContributions;
      const totalInterest = d.earnings;
      // Fórmula baseada na imagem: (Juros Acumulados / Saldo Total) * 100
      // Nota: Na imagem, Ano 1: 646.49 / 12646.49 = 5.11%
      const interestPercentage = totalBalance > 0 ? (totalInterest / totalBalance) * 100 : 0;

      return {
        year: d.month / 12,
        totalBalance,
        totalInvested,
        totalInterest,
        interestPercentage
      };
    });

  if (annualData.length === 0) return null;

  return (
    <Card className="overflow-hidden border-indigo-100 mt-4">
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2 text-indigo-800">
          <CalendarRange className="w-5 h-5" />
          <h3 className="font-bold text-lg">Resumo Anual Consolidado</h3>
        </div>
        <button 
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          {isOpen ? 'Ocultar' : 'Mostrar'}
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isOpen && (
        <div className="mt-6 animate-in fade-in slide-in-from-top-4 duration-300">
          <p className="text-sm text-slate-500 mb-4">
            Evolução do patrimônio ano a ano, destacando a proporção de juros no saldo total.
          </p>
          
          <div className="overflow-x-auto border border-indigo-100 rounded-lg max-h-[500px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-sm text-left">
              <thead className="bg-indigo-50 text-indigo-900 font-semibold sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 border-b border-indigo-200 text-center w-20">Ano</th>
                  <th className="px-4 py-3 border-b border-indigo-200 text-right">Saldo Total R$</th>
                  <th className="px-4 py-3 border-b border-indigo-200 text-right">Total Aportado R$</th>
                  <th className="px-4 py-3 border-b border-indigo-200 text-right">Juros Acumulados R$</th>
                  <th className="px-4 py-3 border-b border-indigo-200 text-right w-24">% Juros</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50">
                {annualData.map((row) => (
                  <tr key={row.year} className="hover:bg-indigo-50/50 transition-colors">
                    <td className="px-4 py-3 text-center font-medium text-slate-700 bg-indigo-50/30">
                      {row.year}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-indigo-900">
                      {formatCurrency(row.totalBalance)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(row.totalInvested)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-600">
                      {formatCurrency(row.totalInterest)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800 bg-yellow-50/50">
                      {row.interestPercentage.toFixed(2)}%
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
