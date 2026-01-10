import React from 'react';
import { SimulationResult } from '../types';
import { Card } from './ui/Card';
import { TrendingUp, Target, Calendar, Wallet } from 'lucide-react';

interface Props {
  result: SimulationResult;
  goal: number;
}

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function SummaryStats({ result, goal }: Props) {
  const percentGoal = Math.min(100, (result.summary.finalNetBalance / goal) * 100);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="bg-gradient-to-br from-primary-50 to-white border-primary-100">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-primary-600 mb-1">Saldo Líquido Final</p>
            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(result.summary.finalNetBalance)}</h3>
          </div>
          <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
            <Wallet size={20} />
          </div>
        </div>
        <div className="mt-4 text-xs text-slate-500">
          Após impostos e taxas
        </div>
      </Card>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Total Investido</p>
            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(result.summary.totalInvested)}</h3>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
            <TrendingUp size={20} />
          </div>
        </div>
        <div className="mt-4 text-xs text-emerald-600 font-medium">
          + {formatCurrency(result.summary.totalInterest - result.summary.totalTax)} de lucro líquido
        </div>
      </Card>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Meta Financeira</p>
            <h3 className="text-2xl font-bold text-slate-900">{percentGoal.toFixed(1)}%</h3>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
            <Target size={20} />
          </div>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-1.5 mt-4">
          <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${percentGoal}%` }}></div>
        </div>
      </Card>

      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Tempo até a Meta</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {result.summary.goalReached 
                ? `${Math.floor((result.summary.timeToGoal || 0) / 12)} anos e ${(result.summary.timeToGoal || 0) % 12} meses`
                : 'Não atingida'}
            </h3>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
            <Calendar size={20} />
          </div>
        </div>
        <div className="mt-4 text-xs text-slate-500">
          Considerando projeção atual
        </div>
      </Card>
    </div>
  );
}
