import React, { useState, useMemo } from 'react';
import { INVESTMENTS, DEFAULT_CONFIG } from './utils/scenarios';
import { calculateProjection, calculateTimeAndCapital, calculateRetirementWithdrawalProjection } from './utils/financeEngine';
import { SimulationConfig, SporadicContribution, InvestmentAsset, Portfolio } from './types';
import { assetToPortfolio } from './utils/portfolioMath';
import { Input } from './components/ui/Input';
import { Card } from './components/ui/Card';
import { ResultsCharts } from './components/ResultsCharts';
import { MonthlyDetailTable } from './components/MonthlyDetailTable';
import { AnnualSummaryTable } from './components/AnnualSummaryTable';
import { RetirementSimulation } from './components/RetirementSimulation';
import { SnowballEffectChart } from './components/SnowballEffectChart';
import { SporadicContributionsManager } from './components/SporadicContributionsManager';
import { PortfolioBuilder } from './components/PortfolioBuilder';
import { 
  TrendingUp, PiggyBank, Award, AlertCircle, Plus, X, Palmtree, Info, ShieldCheck, Globe, CalendarRange, Briefcase
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

function App() {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  
  // Agora gerenciamos CARTEIRAS, não apenas ativos isolados
  // Inicialmente, carregamos o Tesouro Selic como uma "Carteira de um ativo só"
  const [portfolios, setPortfolios] = useState<Portfolio[]>([
    assetToPortfolio(INVESTMENTS['tesouroSelic'])
  ]);
  
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [investmentToAdd, setInvestmentToAdd] = useState('');
  
  // Estados de visualização
  const [showMonthlyTable, setShowMonthlyTable] = useState(false);
  const [selectedPortfolioForTable, setSelectedPortfolioForTable] = useState('');
  
  const [showAnnualTable, setShowAnnualTable] = useState(false);
  const [selectedPortfolioForAnnual, setSelectedPortfolioForAnnual] = useState('');

  const [showWithdrawalProjection, setShowWithdrawalProjection] = useState(false);
  const [selectedPortfolioForWithdrawal, setSelectedPortfolioForWithdrawal] = useState('');

  const handleConfigChange = (field: keyof SimulationConfig, value: any) => {
    setConfig(prev => ({
      ...prev,
      [field]: (field === 'retirementMode' || field === 'showRealReturns' || field === 'preserveCapital') 
        ? value 
        : Number(value)
    }));
  };

  const handleSporadicChange = (contributions: SporadicContribution[]) => {
    setConfig(prev => ({
      ...prev,
      sporadicContributions: contributions
    }));
  };

  // Adiciona um ativo único como se fosse uma carteira
  const handleAddSingleAsset = () => {
    if (investmentToAdd) {
      const asset = INVESTMENTS[investmentToAdd];
      if (asset) {
        // Verifica se já existe para não duplicar
        if (!portfolios.some(p => p.id === asset.id)) {
          setPortfolios([...portfolios, assetToPortfolio(asset)]);
        }
      }
      setInvestmentToAdd('');
    }
  };

  const handleCreatePortfolio = (newPortfolio: Portfolio) => {
    setPortfolios([...portfolios, newPortfolio]);
    setIsBuilderOpen(false);
  };

  const handleRemovePortfolio = (id: string) => {
    setPortfolios(portfolios.filter(p => p.id !== id));
  };

  const availableInvestments = Object.entries(INVESTMENTS)
    .filter(([key]) => !portfolios.some(p => p.id === key));

  // --- MOTOR DE CÁLCULO ---
  // Agora processa Portfólios convertidos em "Ativos Virtuais"
  const projections = useMemo(() => {
    return portfolios.map(portfolio => {
      // Cria um objeto compatível com InvestmentAsset baseado nas stats da carteira
      const virtualAsset: InvestmentAsset = {
        id: portfolio.id,
        name: portfolio.name,
        rate: portfolio.calculatedRate,
        tax: portfolio.calculatedTax,
        color: portfolio.color,
        risk: portfolio.calculatedRisk,
        liquidity: 'Variável',
        minInvestment: 0,
        fgc: false,
        type: 'pos_fixado', // Genérico para carteira mista
        isInternational: portfolio.isInternationalMix
      };

      const timeCapital = calculateTimeAndCapital(virtualAsset, config);
      const data = calculateProjection(virtualAsset, config);

      return {
        key: portfolio.id,
        ...virtualAsset,
        data,
        monthsToTarget: timeCapital ? timeCapital.monthsToAccumulate : null,
        requiredCapital: timeCapital ? timeCapital.requiredCapital : null,
        finalBalance: timeCapital ? timeCapital.balance : null,
        futureMonthlyIncome: timeCapital ? timeCapital.futureMonthlyIncome : undefined
      };
    });
  }, [config, portfolios]);

  const bestOption = useMemo(() => {
    if (projections.length === 0) return null;
    return projections.reduce((best, current) => {
      if (!best) return current;
      if (!current.monthsToTarget) return best;
      if (!best.monthsToTarget) return current;
      return current.monthsToTarget < best.monthsToTarget ? current : best;
    }, null as typeof projections[0] | null);
  }, [projections]);

  const riskAllocation = useMemo(() => {
    const riskMap: Record<string, number> = {};
    projections.forEach(proj => {
      const riskKey = proj.risk;
      riskMap[riskKey] = (riskMap[riskKey] || 0) + 1;
    });
    return Object.entries(riskMap).map(([risk, count]) => ({ risk, count }));
  }, [projections]);

  const RISK_COLORS: Record<string, string> = {
    'Baixo': '#10b981',
    'Baixo (EUA)': '#0ea5e9',
    'Baixo-Médio': '#3b82f6',
    'Médio': '#f59e0b',
    'Médio-Alto': '#1e3a8a',
    'Alto': '#ef4444'
  };

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);

  const formatMonths = (months: number | null) => {
    if (!months) return 'Não atinge';
    const years = Math.floor(months / 12);
    const remaining = months % 12;
    return `${years}a ${remaining}m`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-slate-800">Sistema de Projeção Financeira</h1>
          </div>
          <p className="text-slate-600">Simule e compare diferentes estratégias de investimento e carteiras completas.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          
          {/* Coluna Esquerda: Controles */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Valores (Global para todas as carteiras) */}
            <Card title="Valores" className="h-fit">
              <div className="space-y-4">
                <div className="p-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.retirementMode ?? false}
                      onChange={(e) => handleConfigChange('retirementMode', e.target.checked)}
                      className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                    />
                    <div className="flex items-center gap-2">
                      <Palmtree className="w-5 h-5 text-purple-600" />
                      <span className="font-semibold text-purple-900">Modo Aposentadoria</span>
                    </div>
                  </label>
                </div>

                <Input 
                  label="Investimento Inicial" 
                  prefix="R$" 
                  type="number"
                  value={config.initialAmount}
                  onChange={(e) => handleConfigChange('initialAmount', e.target.value)}
                />
                <Input 
                  label="Aporte Mensal Fixo" 
                  prefix="R$" 
                  type="number"
                  value={config.monthlyContribution}
                  onChange={(e) => handleConfigChange('monthlyContribution', e.target.value)}
                />

                <SporadicContributionsManager 
                  contributions={config.sporadicContributions || []}
                  onChange={handleSporadicChange}
                />

                {config.retirementMode ? (
                  <>
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <Input 
                        label="Renda Mensal Líquida Desejada (Hoje)" 
                        prefix="R$" 
                        type="number"
                        value={config.desiredMonthlyIncome}
                        onChange={(e) => handleConfigChange('desiredMonthlyIncome', e.target.value)}
                        className="bg-purple-50 rounded-md"
                        helperText="Valor com poder de compra atual."
                      />
                      
                      <div className="mt-3 p-3 bg-white border border-purple-200 rounded-md shadow-sm">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.preserveCapital ?? false}
                            onChange={(e) => handleConfigChange('preserveCapital', e.target.checked)}
                            className="w-4 h-4 mt-1 text-purple-600 rounded focus:ring-purple-500"
                          />
                          <div>
                            <span className="text-sm font-semibold text-purple-900 flex items-center gap-1">
                              <ShieldCheck className="w-4 h-4" />
                              Viver de Renda (Preservar Capital)
                            </span>
                          </div>
                        </label>
                      </div>

                      <div className="mt-3">
                        <Input 
                          label="Simular por quantos anos?" 
                          type="number"
                          suffix="anos"
                          value={config.retirementYears}
                          onChange={(e) => handleConfigChange('retirementYears', e.target.value)}
                          className="bg-purple-50 rounded-md"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <Input 
                      label="Meta de Valor" 
                      prefix="R$" 
                      type="number"
                      value={config.targetAmount}
                      onChange={(e) => handleConfigChange('targetAmount', e.target.value)}
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200">
                   <h4 className="text-sm font-semibold text-slate-800 mb-2 flex items-center gap-1">
                     <Globe className="w-4 h-4 text-blue-500" />
                     Cenário Econômico
                   </h4>
                   <Input 
                    label="Inflação Anual (IPCA)" 
                    type="number"
                    suffix="%"
                    step="0.1"
                    value={config.inflationRate}
                    onChange={(e) => handleConfigChange('inflationRate', e.target.value)}
                  />
                  <div className="mt-2">
                    <Input 
                      label="Variação Cambial (Dólar)" 
                      type="number"
                      suffix="%"
                      step="0.1"
                      value={config.exchangeRateAppreciation}
                      onChange={(e) => handleConfigChange('exchangeRateAppreciation', e.target.value)}
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showRealReturns ?? false}
                      onChange={(e) => handleConfigChange('showRealReturns', e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Mostrar retorno real (descontando inflação)
                    </span>
                  </label>
                </div>
              </div>
            </Card>

            {/* Gerenciador de Carteiras (Substitui Seleção Simples) */}
            <Card title="Carteiras e Ativos">
              <div className="space-y-3 mb-4">
                {portfolios.length === 0 ? (
                  <div className="text-center py-6 text-slate-400">
                    <Briefcase className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Nenhuma carteira ou ativo selecionado</p>
                  </div>
                ) : (
                  portfolios.map(item => (
                    <div key={item.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 group relative">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></div>
                          <span className="font-bold text-slate-800 text-sm">{item.name}</span>
                          {item.isInternationalMix && (
                            <span className="bg-blue-100 text-blue-700 text-[10px] px-1.5 py-0.5 rounded-full font-bold">USD</span>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemovePortfolio(item.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="text-xs text-slate-500 mt-1 flex gap-3">
                        <span>Retorno: <strong>{item.calculatedRate.toFixed(2)}%</strong></span>
                        <span>IR Est.: <strong>{item.calculatedTax.toFixed(1)}%</strong></span>
                      </div>
                      
                      {/* Se for uma carteira com múltiplos itens, mostra detalhe */}
                      {item.items.length > 1 && (
                        <div className="mt-2 pt-2 border-t border-slate-200 text-xs text-slate-500">
                          Composição: {item.items.length} ativos
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                {/* Botão para criar carteira complexa */}
                <button
                  onClick={() => setIsBuilderOpen(true)}
                  className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 text-sm font-medium shadow-sm"
                >
                  <Briefcase className="w-4 h-4" />
                  Criar Carteira Personalizada
                </button>

                <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-200"></div>
                    <span className="flex-shrink-0 mx-2 text-xs text-slate-400">OU ADICIONE ATIVO ÚNICO</span>
                    <div className="flex-grow border-t border-slate-200"></div>
                </div>

                {/* Select simples para ativos únicos */}
                <div className="flex gap-2">
                  <select
                    value={investmentToAdd}
                    onChange={(e) => setInvestmentToAdd(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="">Selecione ativo...</option>
                    {availableInvestments.map(([key, inv]) => (
                      <option key={key} value={key}>
                        {inv.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddSingleAsset}
                    disabled={!investmentToAdd}
                    className="px-3 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 disabled:opacity-50 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          </div>

          {/* Coluna Direita: Resultados (Lógica adaptada para lidar com Projections) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Modal de Construção de Carteira */}
            {isBuilderOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                  <PortfolioBuilder 
                    onSave={handleCreatePortfolio} 
                    onCancel={() => setIsBuilderOpen(false)} 
                  />
                </div>
              </div>
            )}

            {/* Melhor Opção */}
            {bestOption && bestOption.monthsToTarget && (
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex items-center gap-3 mb-3">
                  <Award className="w-6 h-6" />
                  <h3 className="text-xl font-bold">
                    {config.retirementMode ? 'Melhor Estratégia' : 'Estratégia Mais Rápida'}
                  </h3>
                </div>
                <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-lg font-semibold mb-2">{bestOption.name}</p>
                    {bestOption.isInternational && (
                       <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full font-bold border border-white/30">
                         USD
                       </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm opacity-90">
                        {config.retirementMode ? 'Tempo para acumular' : 'Tempo até meta'}
                      </p>
                      <p className="text-2xl font-bold">{formatMonths(bestOption.monthsToTarget)}</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Rentabilidade Média</p>
                      <p className="text-2xl font-bold">{bestOption.rate.toFixed(1)}% a.a.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Cards de Resumo */}
            <div className="grid md:grid-cols-2 gap-4">
              {projections.map(proj => {
                const lastData = proj.data[proj.data.length - 1];
                const realReturn = lastData ? ((lastData.balance / lastData.invested) - 1) * 100 : 0;

                return (
                  <Card key={proj.key} className="hover:shadow-md transition-shadow relative overflow-hidden">
                    <div className="flex items-center gap-2 mb-3 mt-1">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: proj.color }}></div>
                      <h3 className="font-bold text-slate-800 text-sm truncate" title={proj.name}>{proj.name}</h3>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Tempo até meta:</span>
                        <span className="font-bold text-blue-600">{formatMonths(proj.monthsToTarget)}</span>
                      </div>
                      
                      {lastData && (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-600">Saldo Final:</span>
                            <span className="font-semibold text-slate-800">{formatCurrency(proj.finalBalance || lastData.balance)}</span>
                          </div>
                          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                            <span className="text-slate-600">Retorno Total:</span>
                            <span className="font-bold text-blue-600">{realReturn.toFixed(1)}%</span>
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Gráficos Principais */}
            <ResultsCharts projections={projections} showRealReturns={config.showRealReturns ?? false} />

            {/* Efeito Bola de Neve */}
            {bestOption && (
              <SnowballEffectChart 
                data={bestOption.data} 
                investmentName={bestOption.name} 
              />
            )}

            {/* Simulação de Retiradas */}
            {config.retirementMode && projections.length > 0 && (
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Palmtree className="w-5 h-5 text-purple-600" />
                    <h3 className="text-lg font-bold text-slate-800">Simulação de Retiradas</h3>
                  </div>
                  <button
                    onClick={() => setShowWithdrawalProjection(!showWithdrawalProjection)}
                    className="text-sm text-purple-600 font-medium hover:underline"
                  >
                    {showWithdrawalProjection ? 'Ocultar' : 'Expandir'}
                  </button>
                </div>

                {showWithdrawalProjection && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Selecione a estratégia
                      </label>
                      <select
                        value={selectedPortfolioForWithdrawal}
                        onChange={(e) => setSelectedPortfolioForWithdrawal(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="">Escolha...</option>
                        {projections.map(proj => (
                          <option key={proj.key} value={proj.key}>
                            {proj.name} - Capital: {formatCurrency(proj.requiredCapital || 0)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedPortfolioForWithdrawal && (() => {
                      const proj = projections.find(p => p.key === selectedPortfolioForWithdrawal);
                      if (!proj || !proj.requiredCapital) return null;

                      const withdrawalIncome = proj.futureMonthlyIncome || config.desiredMonthlyIncome;

                      const withdrawalData = calculateRetirementWithdrawalProjection(
                        proj.rate,
                        proj.tax,
                        proj.requiredCapital,
                        withdrawalIncome,
                        config.retirementYears,
                        config.inflationRate, 
                        proj.isInternational,
                        config.exchangeRateAppreciation
                      );

                      return (
                        <RetirementSimulation 
                          data={withdrawalData} 
                          requiredCapital={proj.requiredCapital} 
                        />
                      );
                    })()}
                  </div>
                )}
              </Card>
            )}

            {/* Tabelas Detalhadas (Mensal e Anual) */}
            {/* ... (Mantém lógica similar para as tabelas, apenas adaptando o select para usar projections) ... */}
            {projections.length > 0 && (
              <>
                <Card>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <CalendarRange className="w-5 h-5 text-indigo-600" />
                      <h3 className="text-lg font-bold text-slate-800">Resumo Anual</h3>
                    </div>
                    <button onClick={() => setShowAnnualTable(!showAnnualTable)} className="text-sm text-indigo-600 font-medium hover:underline">
                      {showAnnualTable ? 'Ocultar' : 'Expandir'}
                    </button>
                  </div>
                  {showAnnualTable && (
                    <div className="space-y-4">
                      <select
                        value={selectedPortfolioForAnnual}
                        onChange={(e) => setSelectedPortfolioForAnnual(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="">Escolha...</option>
                        {projections.map(proj => <option key={proj.key} value={proj.key}>{proj.name}</option>)}
                      </select>
                      {selectedPortfolioForAnnual && (() => {
                        const proj = projections.find(p => p.key === selectedPortfolioForAnnual);
                        return proj ? <AnnualSummaryTable data={proj.data} /> : null;
                      })()}
                    </div>
                  )}
                </Card>

                <Card>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Info className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-bold text-slate-800">Detalhamento Mensal</h3>
                    </div>
                    <button onClick={() => setShowMonthlyTable(!showMonthlyTable)} className="text-sm text-blue-600 font-medium hover:underline">
                      {showMonthlyTable ? 'Ocultar' : 'Expandir'}
                    </button>
                  </div>
                  {showMonthlyTable && (
                    <div className="space-y-4">
                      <select
                        value={selectedPortfolioForTable}
                        onChange={(e) => setSelectedPortfolioForTable(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="">Escolha...</option>
                        {projections.map(proj => <option key={proj.key} value={proj.key}>{proj.name}</option>)}
                      </select>
                      {selectedPortfolioForTable && (() => {
                        const proj = projections.find(p => p.key === selectedPortfolioForTable);
                        if (!proj) return null;
                        const tableData = proj.data.map(d => ({
                            ...d,
                            year: Math.floor(d.month / 12),
                            investedAmount: d.invested,
                            interestAmount: d.earnings,
                            grossBalance: d.balance,
                            taxAmount: d.balance - d.netEarnings - d.invested, 
                            netBalance: d.balance - (d.balance - d.netEarnings - d.invested),
                            inflationAccumulated: 0,
                            monthlyReturn: d.monthlyEarnings
                        }));
                        return <MonthlyDetailTable data={tableData} />;
                      })()}
                    </div>
                  )}
                </Card>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
