import React, { useState } from 'react';
import { SporadicContribution } from '../types';
import { Plus, Trash2, CalendarPlus } from 'lucide-react';
import { Input } from './ui/Input';

interface Props {
  contributions: SporadicContribution[];
  onChange: (contributions: SporadicContribution[]) => void;
}

export function SporadicContributionsManager({ contributions, onChange }: Props) {
  const [month, setMonth] = useState<number | ''>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [label, setLabel] = useState('');

  const handleAdd = () => {
    if (month && amount) {
      const newContribution: SporadicContribution = {
        id: Math.random().toString(36).substr(2, 9),
        month: Number(month),
        amount: Number(amount),
        label: label || `Aporte Mês ${month}`
      };
      
      // Adicionar e ordenar por mês
      const updated = [...contributions, newContribution].sort((a, b) => a.month - b.month);
      onChange(updated);
      
      // Resetar campos
      setMonth('');
      setAmount('');
      setLabel('');
    }
  };

  const handleRemove = (id: string) => {
    onChange(contributions.filter(c => c.id !== id));
  };

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  return (
    <div className="mt-4 pt-4 border-t border-slate-200">
      <div className="flex items-center gap-2 mb-3">
        <CalendarPlus className="w-5 h-5 text-blue-600" />
        <h3 className="text-sm font-bold text-slate-800">Aportes Esporádicos</h3>
      </div>
      
      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-3">
        <div className="grid grid-cols-2 gap-2 mb-2">
          <Input 
            label="Mês do Aporte" 
            type="number" 
            placeholder="Ex: 12" 
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            min="1"
            helperText={month ? `${Math.floor(Number(month)/12)} anos e ${Number(month)%12} meses` : ''}
          />
          <Input 
            label="Valor Extra" 
            type="number" 
            prefix="R$"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
        </div>
        <div className="flex gap-2">
          <Input 
            label="Descrição (Opcional)" 
            type="text" 
            placeholder="Ex: 13º Salário" 
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="flex-1"
          />
          <div className="flex items-end pb-1">
            <button
              onClick={handleAdd}
              disabled={!month || !amount}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors h-[42px]"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {contributions.length > 0 && (
        <div className="space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
          {contributions.map(item => (
            <div key={item.id} className="flex items-center justify-between bg-white p-2 rounded border border-slate-100 text-sm">
              <div>
                <span className="font-semibold text-slate-700 block">{item.label}</span>
                <span className="text-xs text-slate-500">Mês {item.month} ({Math.floor(item.month/12)}a {item.month%12}m)</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-green-600">+{formatCurrency(item.amount)}</span>
                <button 
                  onClick={() => handleRemove(item.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
