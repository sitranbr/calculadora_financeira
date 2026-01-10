import React, { useMemo } from 'react';
import { MonthlyDataPoint } from '../types';
import { Card } from './ui/Card';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList 
} from 'recharts';
import { Snowflake } from 'lucide-react';

interface Props {
  data: MonthlyDataPoint[];
  investmentName: string;
}

const COLORS = [
  '#EAB308', // Amarelo
  '#84CC16', // Lima
  '#22C55E', // Verde
  '#10B981', // Esmeralda
  '#14B8A6', // Teal
  '#06B6D4', // Ciano
  '#0EA5E9', // Sky
  '#3B82F6', // Azul
  '#6366F1', // Índigo
  '#8B5CF6', // Violeta
  '#A855F7', // Roxo
  '#D946EF', // Fuchsia
  '#F43F5E', // Rose
];

export function SnowballEffectChart({ data, investmentName }: Props) {
  // Lógica para definir os "degraus" do gráfico
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const finalBalance = data[data.length - 1].balance;
    
    // Configuração FIXA conforme solicitação:
    // Faixa: 100 Mil até 2 Milhões
    // Passo: 100 Mil
    const step = 100000; 
    const startValue = 100000;
    const maxLimit = 2000000;

    const milestones = [];
    let currentTarget = startValue;
    let previousMonthIndex = 0;

    // Loop para encontrar quando cada degrau é atingido
    // Para quando atingir o limite de 2M ou o saldo final da simulação
    while (currentTarget <= maxLimit && currentTarget <= finalBalance) {
      // Encontra o primeiro mês onde o saldo supera o alvo
      const foundIndex = data.findIndex(d => d.balance >= currentTarget);
      
      if (foundIndex !== -1) {
        // Calcula quanto tempo levou DESDE O ÚLTIMO degrau
        const monthsTaken = foundIndex - previousMonthIndex;
        const yearsTaken = monthsTaken / 12;

        milestones.push({
          label: `${(currentTarget / 1000).toFixed(0)} Mil`, // Ex: 100 Mil, 200 Mil
          value: currentTarget,
          years: Number(yearsTaken.toFixed(2)),
          totalYears: Number((foundIndex / 12).toFixed(2)),
          color: COLORS[milestones.length % COLORS.length]
        });

        previousMonthIndex = foundIndex;
        currentTarget += step;
      } else {
        break;
      }
    }

    return milestones;
  }, [data]);

  if (chartData.length === 0) return null;

  // Ajusta a altura do gráfico dinamicamente baseada no número de barras
  // Mínimo 400px, ou 35px por barra
  const chartHeight = Math.max(400, chartData.length * 35);

  return (
    <Card className="border-slate-200">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2 bg-blue-100 rounded-lg">
          <Snowflake className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800">Efeito Bola de Neve</h3>
          <p className="text-xs text-slate-500">Tempo (em anos) para acumular cada nova faixa de valor (100k em 100k)</p>
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-4 text-sm text-slate-600">
        <p>
          Este gráfico mostra a aceleração dos juros compostos na faixa de <strong>R$ 100 Mil a R$ 2 Milhões</strong>. 
          Note como o tempo para juntar cada nova fatia de R$ 100k diminui drasticamente conforme o patrimônio cresce.
        </p>
      </div>

      <div style={{ height: `${chartHeight}px` }} className="w-full pr-4 transition-all duration-300">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={chartData} 
            layout="vertical" 
            margin={{ top: 5, right: 60, left: 20, bottom: 5 }}
            barSize={24}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
            <XAxis type="number" stroke="#64748b" hide />
            <YAxis 
              dataKey="label" 
              type="category" 
              width={80} 
              tick={{ fill: '#1e293b', fontWeight: 600, fontSize: 13 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              cursor={{ fill: 'transparent' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg z-50">
                      <p className="font-bold text-slate-800">{data.label}</p>
                      <p className="text-sm text-slate-600">
                        Tempo para juntar estes 100k: <span className="font-bold text-blue-600">{data.years} anos</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Tempo total acumulado: {data.totalYears} anos
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="years" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
              <LabelList 
                dataKey="years" 
                position="right" 
                fill="#475569" 
                fontSize={12} 
                fontWeight="bold" 
                formatter={(val: number) => `${val} anos`} 
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-2 text-center">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          Tempo (anos)
        </p>
      </div>
    </Card>
  );
}
