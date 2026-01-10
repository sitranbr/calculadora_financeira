import React, { useState, useMemo } from 'react';
import { INVESTMENTS } from '../utils/scenarios';
import { calculatePortfolioStats } from '../utils/portfolioMath';
import { Portfolio, PortfolioItem, InvestmentAsset } from '../types';
import { Card } from './ui/Card';
import { Input } from './ui/Input';
import { Plus, Trash2, PieChart as PieIcon, Save, X, Briefcase, PlusCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';

interface Props {
  onSave: (portfolio: Portfolio) => void;
  onCancel: () => void;
}

export function PortfolioBuilder({ onSave, onCancel }: Props) {
  const [name, setName] = useState('');
  // Inicia com um item vazio
  const [items, setItems] = useState<PortfolioItem[]>([{ assetId: 'tesouroSelic', weight: 100 }]);
  
  // Estado para ativos personalizados criados nesta sessão
  const [customAssets, setCustomAssets] = useState<Record<string, InvestmentAsset>>({});
  const [isCreatingAsset, setIsCreatingAsset] = useState(false);
  
  // Estado do formulário de novo ativo
  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    rate: '',
    tax: '',
    isInternational: false,
    risk: 'Médio'
  });

  // Combina ativos padrão com os personalizados
  const availableAssets = useMemo(() => ({ ...INVESTMENTS, ...customAssets }), [customAssets]);

  const handleAddItem = () => {
    setItems([...items, { assetId: Object.keys(availableAssets)[0], weight: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  const handleUpdateItem = (index: number, field: keyof PortfolioItem, value: any) => {
    const newItems = [...items];
    // @ts-ignore
    newItems[index][field] = value;
    setItems(newItems);
  };

  const totalWeight = items.reduce((sum, item) => sum + Number(item.weight), 0);
  const isValid = name.trim().length > 0 && totalWeight === 100;

  // Pré-visualização da carteira
  const previewPortfolio = useMemo(() => {
    return calculatePortfolioStats(items, name || 'Nova Carteira', '#6366f1', customAssets);
  }, [items, name, customAssets]);

  const chartData = items.map(item => {
    const asset = availableAssets[item.assetId];
    return {
      name: asset?.name || 'Desconhecido',
      value: Number(item.weight),
      color: asset?.color || '#cbd5e1'
    };
  }).filter(d => d.value > 0);

  const handleSavePortfolio = () => {
    if (isValid) {
      onSave(previewPortfolio);
    }
  };

  // --- Lógica de Criação de Ativo Personalizado ---
  const handleCreateAsset = () => {
    if (!newAssetForm.name || !newAssetForm.rate) return;

    const id = `custom-${Date.now()}`;
    const newAsset: InvestmentAsset = {
      id,
      name: newAssetForm.name,
      rate: Number(newAssetForm.rate),
      tax: Number(newAssetForm.tax) || 0, // Se vazio, assume isento ou preenchido
      color: '#ec4899', // Cor padrão rosa para customizados
      risk: newAssetForm.risk,
      liquidity: 'Variável',
      minInvestment: 0,
      fgc: false,
      type: newAssetForm.isInternational ? 'internacional' : 'pos_fixado',
      isInternational: newAssetForm.isInternational
    };

    setCustomAssets(prev => ({ ...prev, [id]: newAsset }));
    
    // Adiciona automaticamente à lista de itens se houver espaço ou substitui o último se estiver vazio
    // Mas aqui vamos apenas fechar o modal e deixar o usuário selecionar
    setIsCreatingAsset(false);
    setNewAssetForm({ name: '', rate: '', tax: '', isInternational: false, risk: 'Médio' });
  };

  return (
    <Card className="border-indigo-200 shadow-xl bg-white">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
        <div className="p-2 bg-indigo-100 rounded-lg">
          <Briefcase className="w-6 h-6 text-indigo-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Criar Nova Carteira</h2>
          <p className="text-sm text-slate-500">Combine múltiplos ativos para diversificar riscos.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Lado Esquerdo: Formulário */}
        <div className="space-y-6">
          <Input 
            label="Nome da Carteira" 
            placeholder="Ex: Aposentadoria Conservadora"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700">Alocação de Ativos</label>
              <button 
                onClick={() => setIsCreatingAsset(true)}
                className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
              >
                <PlusCircle size={14} />
                Cadastrar Novo Ativo
              </button>
            </div>
            
            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="flex gap-2 items-start animate-in fade-in slide-in-from-left-2">
                  <div className="flex-grow">
                    <select
                      className="w-full rounded-md border-slate-300 py-2 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
                      value={item.assetId}
                      onChange={(e) => handleUpdateItem(index, 'assetId', e.target.value)}
                    >
                      <optgroup label="Padrão">
                        {Object.values(INVESTMENTS).map(asset => (
                          <option key={asset.id} value={asset.id}>{asset.name}</option>
                        ))}
                      </optgroup>
                      {Object.keys(customAssets).length > 0 && (
                        <optgroup label="Personalizados">
                          {Object.values(customAssets).map(asset => (
                            <option key={asset.id} value={asset.id}>{asset.name}</option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                  <div className="w-24 relative">
                    <input
                      type="number"
                      className="block w-full rounded-md border-slate-300 py-2 pl-3 pr-8 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
                      value={item.weight}
                      onChange={(e) => handleUpdateItem(index, 'weight', Number(e.target.value))}
                      min="0"
                      max="100"
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <span className="text-slate-500 sm:text-sm">%</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveItem(index)}
                    className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                    disabled={items.length === 1}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={handleAddItem}
              className="mt-3 flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              <Plus size={16} />
              Adicionar Ativo
            </button>
          </div>

          <div className={`p-4 rounded-lg border ${totalWeight === 100 ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <div className="flex justify-between items-center font-medium">
              <span>Total Alocado:</span>
              <span className="text-lg">{totalWeight}%</span>
            </div>
            {totalWeight !== 100 && (
              <p className="text-xs mt-1">A soma dos pesos deve ser exatamente 100%.</p>
            )}
          </div>
        </div>

        {/* Lado Direito: Preview */}
        <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 flex flex-col">
          <h3 className="text-center font-semibold text-slate-700 mb-4">Simulação da Carteira</h3>
          
          <div className="flex-grow min-h-[200px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <RechartsTooltip formatter={(val: number) => `${val}%`} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <PieIcon className="w-8 h-8 text-slate-300 mx-auto mb-1" />
              </div>
            </div>
          </div>

          <div className="space-y-3 mt-6 pt-6 border-t border-slate-200">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Rentabilidade Média:</span>
              <span className="font-bold text-indigo-600 text-lg">{previewPortfolio.calculatedRate.toFixed(2)}% a.a.</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Imposto Médio (Est.):</span>
              <span className="font-semibold text-slate-800">{previewPortfolio.calculatedTax.toFixed(2)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Risco Ponderado:</span>
              <span className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-bold uppercase">
                {previewPortfolio.calculatedRisk}
              </span>
            </div>
            {previewPortfolio.isInternationalMix && (
              <div className="flex items-center gap-2 justify-center mt-2 p-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                Exposição Internacional (Dólar)
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSavePortfolio}
          disabled={!isValid}
          className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          <Save size={18} />
          Salvar Carteira
        </button>
      </div>

      {/* Modal de Criação de Ativo */}
      {isCreatingAsset && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">Novo Ativo Personalizado</h3>
              <button onClick={() => setIsCreatingAsset(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <Input 
                label="Nome do Ativo" 
                placeholder="Ex: ETF S&P 500, Fundo Imobiliário..." 
                value={newAssetForm.name}
                onChange={(e) => setNewAssetForm({...newAssetForm, name: e.target.value})}
              />
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  label="Rentabilidade Anual" 
                  type="number" 
                  suffix="%"
                  placeholder="10.0"
                  value={newAssetForm.rate}
                  onChange={(e) => setNewAssetForm({...newAssetForm, rate: e.target.value})}
                />
                <Input 
                  label="Imposto de Renda" 
                  type="number" 
                  suffix="%"
                  placeholder="15.0"
                  value={newAssetForm.tax}
                  onChange={(e) => setNewAssetForm({...newAssetForm, tax: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nível de Risco</label>
                <select 
                  className="w-full rounded-md border-slate-300 py-2 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
                  value={newAssetForm.risk}
                  onChange={(e) => setNewAssetForm({...newAssetForm, risk: e.target.value})}
                >
                  <option value="Baixo">Baixo</option>
                  <option value="Baixo-Médio">Baixo-Médio</option>
                  <option value="Médio">Médio</option>
                  <option value="Médio-Alto">Médio-Alto</option>
                  <option value="Alto">Alto</option>
                </select>
              </div>

              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <input 
                  type="checkbox" 
                  id="isInternational"
                  checked={newAssetForm.isInternational}
                  onChange={(e) => setNewAssetForm({...newAssetForm, isInternational: e.target.checked})}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <label htmlFor="isInternational" className="text-sm text-slate-700 cursor-pointer select-none">
                  Ativo Internacional (Dolarizado)
                </label>
              </div>

              <button
                onClick={handleCreateAsset}
                disabled={!newAssetForm.name || !newAssetForm.rate}
                className="w-full py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 mt-2"
              >
                Cadastrar Ativo
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
