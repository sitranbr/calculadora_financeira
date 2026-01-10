import React from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  BarChart, Bar 
} from 'recharts';
import { ProjectionResult } from '../types';
import { Card } from './ui/Card';

interface Props {
  projections: ProjectionResult[];
  showRealReturns: boolean;
}

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);

const formatMonths = (months: number) => {
  if (!months) return 'N/A';
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  return `${years}a ${remainingMonths}m`;
};

export function ResultsCharts({ projections, showRealReturns }: Props) {
  if (projections.length === 0) return null;

  const maxLength = Math.max(...projections.map(p => p.data.length));
  const maxMonthsToTarget = Math.max(...projections.map(p => p.monthsToTarget || 120));
  const displayLimit = Math.min(maxLength, maxMonthsToTarget + 24);

  const chartData = [];
  let maxBalance = 0;

  for (let i = 0; i < displayLimit; i++) {
    const point: any = { month: i };
    projections.forEach(proj => {
      if (i < proj.data.length) {
        const value = showRealReturns ? proj.data[i].realBalance : proj.data[i].balance;
        point[proj.key] = value;
        if (value > maxBalance) maxBalance = value;
      }
    });
    chartData.push(point);
  }

  // OTIMIZAÇÃO: Gerar ticks a cada 50k APENAS se isso não gerar linhas demais no gráfico
  // Isso evita loops excessivos e travamentos se o usuário simular valores muito altos
  const ticks: number[] = [];
  const tickInterval = 50000;
  
  if (maxBalance > 0) {
    const estimatedTicks = maxBalance / tickInterval;
    
    // Se tivermos entre 2 e 20 ticks, forçamos o intervalo de 50k para ficar bonito
    // Se for mais que isso (ex: 100 linhas), deixamos o Recharts decidir (undefined) para não poluir/travar
    if (estimatedTicks >= 2 && estimatedTicks <= 20) {
        const maxTick = Math.ceil(maxBalance / tickInterval) * tickInterval;
        for (let i = 0; i <= maxTick; i += tickInterval) {
            ticks.push(i);
        }
    }
  }

  const barData = projections
    .filter(p => p.monthsToTarget)
    .map(p => ({
      name: p.name.split(' ')[0],
      fullName: p.name,
      months: p.monthsToTarget,
      fill: p.color
    }));

  return (
    <div className="space-y-6">
      <Card title={`Evolução do Patrimônio ${showRealReturns ? '(Valores Reais)' : '(Nominal)'}`}>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="month" 
                label={{ value: 'Meses', position: 'insideBottom', offset: -5 }}
                stroke="#64748b"
                tickFormatter={(val) => val === 0 ? '0' : `${Math.floor(val/12)}a`}
              />
              <YAxis 
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                stroke="#64748b"
                ticks={ticks.length > 0 ? ticks : undefined}
                domain={['dataMin', 'auto']}
              />
              <Tooltip 
                formatter={(value: number) => formatCurrency(value)}
                labelFormatter={(month) => `Mês ${month} (${Math.floor(Number(month)/12)} anos)`}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend />
              {projections.map(proj => (
                <Line
                  key={proj.key}
                  type="monotone"
                  dataKey={proj.key}
                  name={proj.name}
                  stroke={proj.color}
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {projections.length > 1 && barData.length > 0 && (
        <Card title="Comparação: Tempo até a Meta">
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} stroke="#64748b" fontSize={12} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  formatter={(value: number) => formatMonths(value)}
                  labelFormatter={(label) => barData.find(b => b.name === label)?.fullName}
                />
                <Bar dataKey="months" radius={[0, 4, 4, 0]} barSize={30}>
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}
