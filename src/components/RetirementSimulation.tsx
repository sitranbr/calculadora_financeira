import React from 'react';
import { WithdrawalDataPoint } from '../types';
import { Card } from './ui/Card';
import { Palmtree } from 'lucide-react';

interface Props {
  data: WithdrawalDataPoint[];
  requiredCapital: number;
}

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function RetirementSimulation({ data, requiredCapital }: Props) {
  if (!data || data.length === 0) return null;

  const totalWithdrawn = data.reduce((acc, curr) => acc + curr.withdrawal, 0);
  const totalEarningsInRetirement = data.reduce((acc, curr) => acc + curr.earnings, 0);
  
  // O saldo final é o saldo do último mês simulado
  const finalBalance = data[data.length - 1].finalBalance;

  return (
    <div className="space-y-6 mt-8">
      <div className="flex items-center gap-2 mb-2">
        <Palmtree className="w-6 h-6 text-purple-600" />
        <h2 className="text-xl font-bold text-slate-800">Simulação de Aposentadoria (Fase de Usufruto)</h2>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-1 bg-purple-500 w-full"></div>
          <div className="p-4">
            <p className="text-xs text-purple-600 font-medium mb-1">Capital Inicial Necessário</p>
            <h3 className="text-xl font-bold text-slate-800">{formatCurrency(requiredCapital)}</h3>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-1 bg-green-500 w-full"></div>
          <div className="p-4">
            <p className="text-xs text-green-600 font-medium mb-1">Total Retirado</p>
            <h3 className="text-xl font-bold text-slate-800">{formatCurrency(totalWithdrawn)}</h3>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-1 bg-blue-500 w-full"></div>
          <div className="p-4">
            <p className="text-xs text-blue-600 font-medium mb-1">Rendimentos Líquidos</p>
            <h3 className="text-xl font-bold text-slate-800">{formatCurrency(totalEarningsInRetirement)}</h3>
            <p className="text-[10px] text-slate-400 mt-1">Já descontado Imposto de Renda</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-1 bg-slate-500 w-full"></div>
          <div className="p-4">
            <p className="text-xs text-slate-600 font-medium mb-1">Saldo Final (Herança)</p>
            <h3 className="text-xl font-bold text-slate-800">{formatCurrency(finalBalance)}</h3>
          </div>
        </div>
      </div>

      {/* Tabela de Retiradas */}
      <Card className="border-purple-100">
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto scrollbar-thin rounded-lg border border-purple-100">
          <table className="w-full text-sm text-left">
            <thead className="bg-purple-50 text-purple-900 font-semibold sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 border-b border-purple-200">Mês</th>
                <th className="px-4 py-3 border-b border-purple-200 text-right">Saldo Inicial</th>
                <th className="px-4 py-3 border-b border-purple-200 text-right">Rendimento Líquido</th>
                <th className="px-4 py-3 border-b border-purple-200 text-right">Rentab. Real (Líq.)</th>
                <th className="px-4 py-3 border-b border-purple-200 text-right">Retirada</th>
                <th className="px-4 py-3 border-b border-purple-200 text-right">Saldo Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {data.map((row) => (
                <tr key={row.month} className="hover:bg-purple-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Mês {row.month}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {formatCurrency(row.initialBalance)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-600">
                    +{formatCurrency(row.earnings)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-blue-600">
                    {(row.realMonthlyRate * 100).toFixed(2)}%
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-red-500">
                    -{formatCurrency(row.withdrawal)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-purple-900">
                    {formatCurrency(row.finalBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800">
        <strong>Nota:</strong> A simulação já desconta o Imposto de Renda sobre os rendimentos mensais, garantindo que o valor da retirada seja líquido. A coluna "Rentab. Real (Líq.)" mostra o quanto seu dinheiro rendeu acima da inflação, já livre de impostos.
      </div>
    </div>
  );
}
