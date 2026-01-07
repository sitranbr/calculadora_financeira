import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, DollarSign, Calendar, Target, Calculator, PiggyBank, AlertCircle, Info, Award, Plus, X, Table, Palmtree } from 'lucide-react';

const FinancialProjectionSystem = () => {
  const [initialAmount, setInitialAmount] = useState(50000);
  const [monthlyContribution, setMonthlyContribution] = useState(3000);
  const [targetAmount, setTargetAmount] = useState(200000);
  const [inflationRate, setInflationRate] = useState(4.06);
  const [showRealReturns, setShowRealReturns] = useState(false);
  const [selectedInvestments, setSelectedInvestments] = useState(['tesouroSelic']);
  const [investmentToAdd, setInvestmentToAdd] = useState('');
  const [showMonthlyTable, setShowMonthlyTable] = useState(false);
  const [selectedInvestmentForTable, setSelectedInvestmentForTable] = useState('');
  const [retirementMode, setRetirementMode] = useState(false);
  const [desiredMonthlyIncome, setDesiredMonthlyIncome] = useState(5000);
  const [retirementYears, setRetirementYears] = useState(30);
  const [showWithdrawalProjection, setShowWithdrawalProjection] = useState(false);
  const [selectedInvestmentForWithdrawal, setSelectedInvestmentForWithdrawal] = useState('');

  const investments = {
    tesouroSelic: {
      name: 'Tesouro Selic / CDB 100% CDI',
      rate: 0.12,
      tax: 0.175, // IR 17,5% (prazo >720 dias)
      color: '#10b981',
      risk: 'Baixo',
      liquidity: 'Alta',
      minInvestment: 100,
      fgc: true
    },
    cdb120: {
      name: 'CDB 120% CDI',
      rate: 0.14,
      tax: 0.175,
      color: '#3b82f6',
      risk: 'Baixo-Médio',
      liquidity: 'Média',
      minInvestment: 1000,
      fgc: true
    },
    lci105: {
      name: 'LCI/LCA 105% CDI (Isento IR)',
      rate: 0.15,
      tax: 0,
      color: '#8b5cf6',
      risk: 'Baixo-Médio',
      liquidity: 'Baixa',
      minInvestment: 5000,
      fgc: true
    },
    tesouroIPCA: {
      name: 'Tesouro IPCA+ (IPCA + 6,5%)',
      rate: 0.11,
      tax: 0.175,
      color: '#f59e0b',
      risk: 'Baixo',
      liquidity: 'Média',
      minInvestment: 30,
      fgc: false
    },
    prefixado: {
      name: 'Prefixado 14% a.a.',
      rate: 0.14,
      tax: 0.175,
      color: '#ec4899',
      risk: 'Médio',
      liquidity: 'Baixa',
      minInvestment: 1000,
      fgc: true
    },
    acoes: {
      name: 'Ações (estimativa 18% a.a.)',
      rate: 0.18,
      tax: 0.15, // 15% sobre ganhos
      color: '#ef4444',
      risk: 'Alto',
      liquidity: 'Alta',
      minInvestment: 100,
      fgc: false
    }
  };

  const calculateProjection = (rate, tax, months = 120) => {
    const monthlyRate = rate / 12;
    const monthlyInflation = inflationRate / 100 / 12;
    let balance = initialAmount;
    const projection = [];

    for (let month = 0; month <= months; month++) {
      const invested = initialAmount + (monthlyContribution * month);
      const earnings = balance - invested;
      const realBalance = showRealReturns ? balance / Math.pow(1 + monthlyInflation, month) : balance;
      
      // Cálculo do rendimento do mês
      const previousBalance = month === 0 ? initialAmount : projection[month - 1].balance;
      const monthlyEarnings = month === 0 ? 0 : (balance - monthlyContribution) - previousBalance;
      
      projection.push({
        month,
        balance: Math.round(balance),
        realBalance: Math.round(realBalance),
        invested: invested,
        earnings: Math.round(earnings),
        netEarnings: Math.round(earnings * (1 - tax)),
        monthlyEarnings: Math.round(monthlyEarnings),
        monthlyContribution: month === 0 ? initialAmount : monthlyContribution,
        accumulatedContributions: invested
      });

      if (balance >= targetAmount && projection.length > 1) {
        break;
      }

      balance = balance * (1 + monthlyRate) + monthlyContribution;
    }

    return projection;
  };

  const calculateRetirementNeeds = (monthlyIncome, years, rate) => {
    // Calcula quanto precisa acumular para ter uma renda mensal por X anos
    const months = years * 12;
    const monthlyRate = rate / 12;
    
    // Fórmula do valor presente de uma anuidade
    // O capital será consumido gradualmente até chegar próximo de zero
    const requiredCapital = monthlyIncome * ((1 - Math.pow(1 + monthlyRate, -months)) / monthlyRate);
    
    return Math.round(requiredCapital);
  };

  const calculateRetirementWithdrawalProjection = (rate, requiredCapital, monthlyIncome, years) => {
    // Simula a fase de retirada: saldo vai diminuindo mês a mês
    const months = years * 12;
    const monthlyRate = rate / 12;
    let balance = requiredCapital;
    const withdrawalData = [];

    for (let month = 0; month <= months; month++) {
      const monthlyEarnings = balance * monthlyRate;
      
      withdrawalData.push({
        month,
        balance: Math.round(Math.max(0, balance)),
        withdrawal: month === 0 ? 0 : monthlyIncome,
        earnings: Math.round(monthlyEarnings),
        netBalance: Math.round(Math.max(0, balance - monthlyIncome))
      });

      // O saldo diminui: rende juros mas você retira a renda mensal
      balance = balance * (1 + monthlyRate) - monthlyIncome;
      
      // Para quando o saldo zerar
      if (balance <= 0) break;
    }

    return withdrawalData;
  };

  const calculateRetirementProjection = (rate, tax) => {
    const monthlyRate = rate / 12;
    let balance = initialAmount;
    let months = 0;
    
    // Fase de acumulação
    while (months < 600) { // limite de 50 anos
      if (retirementMode) {
        const requiredCapital = calculateRetirementNeeds(desiredMonthlyIncome, retirementYears, rate);
        if (balance >= requiredCapital) {
          return {
            monthsToAccumulate: months,
            requiredCapital,
            balance: Math.round(balance)
          };
        }
      } else {
        if (balance >= targetAmount) {
          return {
            monthsToAccumulate: months,
            requiredCapital: targetAmount,
            balance: Math.round(balance)
          };
        }
      }
      
      balance = balance * (1 + monthlyRate) + monthlyContribution;
      months++;
    }
    
    return null;
  };

  const selectedInvestmentsList = selectedInvestments;

  const availableInvestments = Object.entries(investments)
    .filter(([key]) => !selectedInvestments.includes(key));

  const handleAddInvestment = () => {
    if (investmentToAdd && !selectedInvestments.includes(investmentToAdd)) {
      setSelectedInvestments([...selectedInvestments, investmentToAdd]);
      setInvestmentToAdd('');
    }
  };

  const handleRemoveInvestment = (key) => {
    setSelectedInvestments(selectedInvestments.filter(inv => inv !== key));
  };

  const projections = useMemo(() => {
    return selectedInvestmentsList.map(key => {
      const retirementCalc = calculateRetirementProjection(investments[key].rate, investments[key].tax);
      return {
        key,
        ...investments[key],
        data: calculateProjection(investments[key].rate, investments[key].tax),
        monthsToTarget: retirementCalc ? retirementCalc.monthsToAccumulate : null,
        requiredCapital: retirementCalc ? retirementCalc.requiredCapital : null,
        finalBalance: retirementCalc ? retirementCalc.balance : null
      };
    });
  }, [initialAmount, monthlyContribution, targetAmount, inflationRate, showRealReturns, selectedInvestments, retirementMode, desiredMonthlyIncome, retirementYears]);

  const chartData = useMemo(() => {
    if (projections.length === 0) return [];
    
    const maxLength = Math.max(...projections.map(p => p.data.length));
    const data = [];

    for (let i = 0; i < maxLength; i++) {
      const point = { month: i };
      projections.forEach(proj => {
        if (i < proj.data.length) {
          point[proj.key] = showRealReturns ? proj.data[i].realBalance : proj.data[i].balance;
        }
      });
      data.push(point);
    }

    return data;
  }, [projections, showRealReturns]);

  const bestInvestment = useMemo(() => {
    if (projections.length === 0) return null;
    return projections.reduce((best, current) => {
      if (!best) return current;
      if (!current.monthsToTarget) return best;
      if (!best.monthsToTarget) return current;
      return current.monthsToTarget < best.monthsToTarget ? current : best;
    }, null);
  }, [projections]);

  const riskAllocation = useMemo(() => {
    if (projections.length === 0) return [];
    
    const riskMap = {
      'Baixo': 0,
      'Baixo-Médio': 0,
      'Médio': 0,
      'Alto': 0
    };

    projections.forEach(proj => {
      riskMap[proj.risk] = (riskMap[proj.risk] || 0) + 1;
    });

    return Object.entries(riskMap)
      .filter(([_, count]) => count > 0)
      .map(([risk, count]) => ({ risk, count }));
  }, [projections]);

  const RISK_COLORS = {
    'Baixo': '#10b981',
    'Baixo-Médio': '#3b82f6',
    'Médio': '#f59e0b',
    'Alto': '#ef4444'
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatMonths = (months) => {
    if (!months) return 'Não atinge';
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return `${years}a ${remainingMonths}m`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-slate-800">Sistema de Projeção Financeira</h1>
          </div>
          <p className="text-slate-600">Simule e compare diferentes investimentos baseados em índices brasileiros (Selic, CDI, IPCA)</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Configurações */}
          <div className="lg:col-span-1 space-y-6">
            {/* Valores Iniciais */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Calculator className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-slate-800">Valores</h2>
              </div>

              <div className="space-y-4">
                {/* Toggle Modo Aposentadoria */}
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={retirementMode}
                      onChange={(e) => setRetirementMode(e.target.checked)}
                      className="w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="flex items-center gap-2">
                      <Palmtree className="w-5 h-5 text-purple-600" />
                      <span className="font-semibold text-purple-900">Modo Aposentadoria</span>
                    </div>
                  </label>
                  <p className="text-xs text-purple-700 mt-2 ml-8">
                    Calcule quanto precisa juntar para ter uma renda mensal específica por determinado período
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Investimento Inicial
                  </label>
                  <input
                    type="number"
                    value={initialAmount}
                    onChange={(e) => setInitialAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    step="1000"
                  />
                  <p className="text-sm text-slate-500 mt-1">{formatCurrency(initialAmount)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Aporte Mensal
                  </label>
                  <input
                    type="number"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    step="100"
                  />
                  <p className="text-sm text-slate-500 mt-1">{formatCurrency(monthlyContribution)}</p>
                </div>

                {retirementMode ? (
                  <>
                    <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <label className="block text-sm font-medium text-purple-900 mb-2">
                        Renda Mensal Desejada na Aposentadoria
                      </label>
                      <input
                        type="number"
                        value={desiredMonthlyIncome}
                        onChange={(e) => setDesiredMonthlyIncome(Number(e.target.value))}
                        className="w-full px-4 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        step="500"
                      />
                      <p className="text-sm text-purple-600 mt-1">{formatCurrency(desiredMonthlyIncome)}/mês</p>
                    </div>

                    <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <label className="block text-sm font-medium text-purple-900 mb-2">
                        Por quantos anos deseja receber essa renda?
                      </label>
                      <input
                        type="number"
                        value={retirementYears}
                        onChange={(e) => setRetirementYears(Number(e.target.value))}
                        className="w-full px-4 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        step="1"
                        min="1"
                        max="50"
                      />
                      <p className="text-sm text-purple-600 mt-1">{retirementYears} anos ({retirementYears * 12} meses)</p>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Meta de Valor
                    </label>
                    <input
                      type="number"
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      step="10000"
                    />
                    <p className="text-sm text-slate-500 mt-1">{formatCurrency(targetAmount)}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Inflação Anual (IPCA)
                  </label>
                  <input
                    type="number"
                    value={inflationRate}
                    onChange={(e) => setInflationRate(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    step="0.1"
                    min="0"
                    max="20"
                  />
                  <p className="text-sm text-slate-500 mt-1">{inflationRate.toFixed(2)}% ao ano</p>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRealReturns}
                      onChange={(e) => setShowRealReturns(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Mostrar retorno real (descontando inflação)
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Seleção de Investimentos */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <PiggyBank className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-slate-800">Investimentos</h2>
              </div>

              {/* Investimentos Selecionados */}
              <div className="space-y-2 mb-4">
                {selectedInvestments.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <PiggyBank className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Nenhum investimento selecionado</p>
                  </div>
                ) : (
                  selectedInvestments.map(key => {
                    const inv = investments[key];
                    return (
                      <div key={key} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: inv.color }}></div>
                            <span className="font-medium text-slate-800 text-sm">{inv.name}</span>
                          </div>
                          <div className="text-xs text-slate-500 space-y-0.5">
                            <div>{(inv.rate * 100).toFixed(1)}% a.a. • IR: {(inv.tax * 100).toFixed(1)}%</div>
                            <div>Risco: {inv.risk} • Liquidez: {inv.liquidity}</div>
                            <div>Mín: {formatCurrency(inv.minInvestment)} • {inv.fgc ? '✓ FGC' : '✗ Sem FGC'}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveInvestment(key)}
                          className="mt-1 p-1 hover:bg-red-100 rounded-lg transition-colors"
                          title="Remover investimento"
                        >
                          <X className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Adicionar Novo Investimento */}
              {availableInvestments.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Adicionar Investimento
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={investmentToAdd}
                      onChange={(e) => setInvestmentToAdd(e.target.value)}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    >
                      <option value="">Selecione um investimento...</option>
                      {availableInvestments.map(([key, inv]) => (
                        <option key={key} value={key}>
                          {inv.name} - {(inv.rate * 100).toFixed(1)}% a.a.
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddInvestment}
                      disabled={!investmentToAdd}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-sm font-medium">Adicionar</span>
                    </button>
                  </div>
                </div>
              )}

              {availableInvestments.length === 0 && selectedInvestments.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <p className="text-sm text-slate-500 text-center">
                    Todos os investimentos foram adicionados
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Resultados */}
          <div className="lg:col-span-2 space-y-6">
            {/* Melhor Investimento */}
            {bestInvestment && bestInvestment.monthsToTarget && (
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex items-center gap-3 mb-3">
                  <Award className="w-6 h-6" />
                  <h3 className="text-xl font-bold">
                    {retirementMode ? 'Melhor Opção para sua Aposentadoria' : 'Melhor Opção para sua Meta'}
                  </h3>
                </div>
                <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                  <p className="text-lg font-semibold mb-2">{bestInvestment.name}</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm opacity-90">
                        {retirementMode ? 'Tempo para acumular' : 'Tempo até meta'}
                      </p>
                      <p className="text-2xl font-bold">{formatMonths(bestInvestment.monthsToTarget)}</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Rentabilidade</p>
                      <p className="text-2xl font-bold">{(bestInvestment.rate * 100).toFixed(1)}% a.a.</p>
                    </div>
                  </div>
                  {retirementMode && (
                    <div className="mt-4 pt-4 border-t border-white/20">
                      <p className="text-sm opacity-90 mb-2">Capital necessário para aposentadoria:</p>
                      <p className="text-2xl font-bold">{formatCurrency(bestInvestment.requiredCapital)}</p>
                      <p className="text-xs opacity-75 mt-1">
                        Com esse valor, você receberá {formatCurrency(desiredMonthlyIncome)}/mês por {retirementYears} anos
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Distribuição de Risco */}
            {riskAllocation.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-bold text-slate-800">Análise de Risco da Carteira</h3>
                </div>
                <div className="flex items-center gap-8">
                  <div className="w-48 h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={riskAllocation}
                          dataKey="count"
                          nameKey="risk"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={(entry) => entry.risk}
                        >
                          {riskAllocation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.risk]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-600 mb-3">
                      {projections.length === 1 ? 'Você selecionou 1 investimento:' : `Você selecionou ${projections.length} investimentos:`}
                    </p>
                    <div className="space-y-2">
                      {riskAllocation.map(item => (
                        <div key={item.risk} className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded" style={{ backgroundColor: RISK_COLORS[item.risk] }}></div>
                          <span className="text-sm font-medium text-slate-700">
                            {item.risk}: {item.count} {item.count === 1 ? 'opção' : 'opções'}
                          </span>
                        </div>
                      ))}
                    </div>
                    {projections.some(p => p.risk === 'Alto') && (
                      <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                        <p className="text-xs text-orange-800">
                          ⚠️ Sua carteira contém investimentos de alto risco. Certifique-se de estar confortável com possíveis perdas.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Cards de Resumo */}
            {projections.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                {projections.map(proj => {
                  const finalData = proj.data[proj.data.length - 1];
                  const realReturn = ((finalData.balance / (finalData.invested)) - 1) * 100;
                  return (
                    <div key={proj.key} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: proj.color }}></div>
                        <h3 className="font-bold text-slate-800 text-sm">{proj.name}</h3>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">
                            {retirementMode ? 'Tempo para acumular:' : 'Tempo até meta:'}
                          </span>
                          <span className="font-bold text-blue-600">{formatMonths(proj.monthsToTarget)}</span>
                        </div>
                        
                        {retirementMode && (
                          <>
                            <div className="flex justify-between items-center bg-purple-50 p-2 rounded">
                              <span className="text-xs text-purple-700 font-medium">Capital necessário:</span>
                              <span className="font-bold text-purple-900">{formatCurrency(proj.requiredCapital)}</span>
                            </div>
                            <div className="flex justify-between items-center bg-purple-50 p-2 rounded">
                              <span className="text-xs text-purple-700 font-medium">Renda mensal:</span>
                              <span className="font-bold text-purple-900">{formatCurrency(desiredMonthlyIncome)}</span>
                            </div>
                            <div className="flex justify-between items-center bg-purple-50 p-2 rounded">
                              <span className="text-xs text-purple-700 font-medium">Durante:</span>
                              <span className="font-bold text-purple-900">{retirementYears} anos</span>
                            </div>
                          </>
                        )}
                        
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">Valor acumulado:</span>
                          <span className="font-semibold text-slate-800">{formatCurrency(proj.finalBalance || finalData.balance)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">Ganhos brutos:</span>
                          <span className="font-semibold text-green-600">{formatCurrency(finalData.earnings)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">Ganhos líquidos (após IR):</span>
                          <span className="font-semibold text-green-700">{formatCurrency(finalData.netEarnings)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">Investido:</span>
                          <span className="font-semibold text-slate-600">{formatCurrency(finalData.invested)}</span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                          <span className="text-xs text-slate-600">Retorno total:</span>
                          <span className="font-bold text-blue-600">{realReturn.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Gráfico de Evolução */}
            {chartData.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-800">
                    Evolução do Patrimônio {showRealReturns && '(Valores Reais)'}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Info className="w-4 h-4" />
                    <span>{showRealReturns ? 'Descontando inflação' : 'Valores nominais'}</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="month" 
                      label={{ value: 'Meses', position: 'insideBottom', offset: -5 }}
                      stroke="#64748b"
                    />
                    <YAxis 
                      tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                      stroke="#64748b"
                    />
                    <Tooltip 
                      formatter={(value) => formatCurrency(value)}
                      labelFormatter={(month) => `Mês ${month}`}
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
            )}

            {/* Comparação de Tempo */}
            {projections.length > 1 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Comparação: Tempo até Meta</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={projections.filter(p => p.monthsToTarget).map(p => ({
                    name: p.name.split(' ')[0],
                    months: p.monthsToTarget,
                    fill: p.color
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" />
                    <YAxis label={{ value: 'Meses', angle: -90, position: 'insideLeft' }} stroke="#64748b" />
                    <Tooltip formatter={(value) => `${formatMonths(value)}`} />
                    <Bar dataKey="months" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Simulação de Retiradas na Aposentadoria */}
            {retirementMode && projections.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Palmtree className="w-5 h-5 text-purple-600" />
                    <h3 className="text-lg font-bold text-slate-800">Simulação da Fase de Aposentadoria</h3>
                  </div>
                  <button
                    onClick={() => setShowWithdrawalProjection(!showWithdrawalProjection)}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                  >
                    {showWithdrawalProjection ? 'Ocultar Simulação' : 'Mostrar Simulação'}
                  </button>
                </div>

                {showWithdrawalProjection && (
                  <>
                    <div className="mb-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
                      <p className="text-sm text-purple-900 font-medium mb-2">
                        ⚠️ <strong>Como funciona:</strong>
                      </p>
                      <p className="text-sm text-purple-800">
                        Durante a aposentadoria, você retira {formatCurrency(desiredMonthlyIncome)} por mês enquanto 
                        o capital restante continua rendendo. O saldo diminui gradualmente até se esgotar ao final 
                        do período planejado ({retirementYears} anos).
                      </p>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Selecione o investimento para simular as retiradas
                      </label>
                      <select
                        value={selectedInvestmentForWithdrawal}
                        onChange={(e) => setSelectedInvestmentForWithdrawal(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                      >
                        <option value="">Escolha um investimento...</option>
                        {projections.map(proj => (
                          <option key={proj.key} value={proj.key}>
                            {proj.name} - Capital: {formatCurrency(proj.requiredCapital)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedInvestmentForWithdrawal && (() => {
                      const selectedProj = projections.find(p => p.key === selectedInvestmentForWithdrawal);
                      if (!selectedProj) return null;

                      const withdrawalData = calculateRetirementWithdrawalProjection(
                        selectedProj.rate,
                        selectedProj.requiredCapital,
                        desiredMonthlyIncome,
                        retirementYears
                      );

                      const finalBalance = withdrawalData[withdrawalData.length - 1].balance;
                      const totalWithdrawn = desiredMonthlyIncome * (withdrawalData.length - 1);
                      const totalEarnings = withdrawalData.reduce((sum, d) => sum + d.earnings, 0);

                      return (
                        <>
                          {/* Gráfico de Evolução do Saldo */}
                          <div className="mb-6">
                            <ResponsiveContainer width="100%" height={300}>
                              <LineChart data={withdrawalData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis 
                                  dataKey="month" 
                                  label={{ value: 'Meses de Aposentadoria', position: 'insideBottom', offset: -5 }}
                                  stroke="#64748b"
                                />
                                <YAxis 
                                  tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                                  stroke="#64748b"
                                />
                                <Tooltip 
                                  formatter={(value) => formatCurrency(value)}
                                  labelFormatter={(month) => `Mês ${month}`}
                                />
                                <Legend />
                                <Line
                                  type="monotone"
                                  dataKey="balance"
                                  name="Saldo Restante"
                                  stroke="#9333ea"
                                  strokeWidth={3}
                                  dot={false}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>

                          {/* Resumo da Simulação */}
                          <div className="grid md:grid-cols-4 gap-4 mb-4">
                            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                              <p className="text-xs text-purple-700 mb-1">Capital Inicial</p>
                              <p className="text-lg font-bold text-purple-900">
                                {formatCurrency(selectedProj.requiredCapital)}
                              </p>
                            </div>
                            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                              <p className="text-xs text-green-700 mb-1">Total Retirado</p>
                              <p className="text-lg font-bold text-green-900">
                                {formatCurrency(totalWithdrawn)}
                              </p>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                              <p className="text-xs text-blue-700 mb-1">Rendimentos no Período</p>
                              <p className="text-lg font-bold text-blue-900">
                                {formatCurrency(totalEarnings)}
                              </p>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                              <p className="text-xs text-slate-700 mb-1">Saldo Final</p>
                              <p className="text-lg font-bold text-slate-900">
                                {formatCurrency(finalBalance)}
                              </p>
                            </div>
                          </div>

                          {/* Tabela Detalhada */}
                          <div className="overflow-x-auto">
                            <div className="max-h-80 overflow-y-auto border border-purple-200 rounded-lg">
                              <table className="w-full text-sm">
                                <thead className="bg-purple-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-3 text-left font-semibold text-purple-900 border-b border-purple-200">Mês</th>
                                    <th className="px-4 py-3 text-right font-semibold text-purple-900 border-b border-purple-200">Saldo Inicial</th>
                                    <th className="px-4 py-3 text-right font-semibold text-purple-900 border-b border-purple-200">Rendimento</th>
                                    <th className="px-4 py-3 text-right font-semibold text-purple-900 border-b border-purple-200">Retirada</th>
                                    <th className="px-4 py-3 text-right font-semibold text-purple-900 border-b border-purple-200">Saldo Final</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-purple-100">
                                  {withdrawalData.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-purple-50 transition-colors">
                                      <td className="px-4 py-3 font-medium text-slate-700">
                                        {row.month === 0 ? 'Início' : `Mês ${row.month}`}
                                      </td>
                                      <td className="px-4 py-3 text-right text-slate-700">
                                        {formatCurrency(row.balance)}
                                      </td>
                                      <td className="px-4 py-3 text-right text-green-600 font-medium">
                                        +{formatCurrency(row.earnings)}
                                      </td>
                                      <td className="px-4 py-3 text-right text-red-600 font-medium">
                                        {row.withdrawal > 0 ? `-${formatCurrency(row.withdrawal)}` : '-'}
                                      </td>
                                      <td className="px-4 py-3 text-right font-semibold text-purple-900">
                                        {formatCurrency(row.netBalance)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* Alerta sobre o saldo final */}
                          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-900">
                              <strong>💡 Importante:</strong> O capital de {formatCurrency(selectedProj.requiredCapital)} será 
                              {finalBalance < 1000 ? ' totalmente consumido' : ' parcialmente consumido'} ao longo 
                              dos {retirementYears} anos. Você retirará um total de {formatCurrency(totalWithdrawn)}, 
                              mas o investimento renderá {formatCurrency(totalEarnings)} durante esse período, 
                              permitindo retiradas maiores que o capital inicial.
                            </p>
                          </div>
                        </>
                      );
                    })()}

                    {!selectedInvestmentForWithdrawal && (
                      <div className="text-center py-8 text-slate-400">
                        <Palmtree className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Selecione um investimento para ver a simulação de retiradas</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Tabela de Rendimentos Mensais */}
            {projections.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Table className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-bold text-slate-800">Rendimento Mês a Mês</h3>
                  </div>
                  <button
                    onClick={() => setShowMonthlyTable(!showMonthlyTable)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  >
                    {showMonthlyTable ? 'Ocultar Tabela' : 'Mostrar Tabela'}
                  </button>
                </div>

                {showMonthlyTable && (
                  <>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Selecione o investimento para visualizar
                      </label>
                      <select
                        value={selectedInvestmentForTable}
                        onChange={(e) => setSelectedInvestmentForTable(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                      >
                        <option value="">Escolha um investimento...</option>
                        {projections.map(proj => (
                          <option key={proj.key} value={proj.key}>
                            {proj.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedInvestmentForTable && (() => {
                      const selectedProj = projections.find(p => p.key === selectedInvestmentForTable);
                      if (!selectedProj) return null;

                      return (
                        <div className="overflow-x-auto">
                          <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-lg">
                            <table className="w-full text-sm">
                              <thead className="bg-slate-50 sticky top-0">
                                <tr>
                                  <th className="px-4 py-3 text-left font-semibold text-slate-700 border-b border-slate-200">Mês</th>
                                  <th className="px-4 py-3 text-right font-semibold text-slate-700 border-b border-slate-200">Aporte</th>
                                  <th className="px-4 py-3 text-right font-semibold text-slate-700 border-b border-slate-200">Rendimento</th>
                                  <th className="px-4 py-3 text-right font-semibold text-slate-700 border-b border-slate-200">Saldo Total</th>
                                  <th className="px-4 py-3 text-right font-semibold text-slate-700 border-b border-slate-200">Total Investido</th>
                                  <th className="px-4 py-3 text-right font-semibold text-slate-700 border-b border-slate-200">Ganho Acumulado</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200">
                                {selectedProj.data.map((row, idx) => (
                                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3 font-medium text-slate-700">
                                      {row.month === 0 ? 'Inicial' : `Mês ${row.month}`}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">
                                      {formatCurrency(row.monthlyContribution)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-green-600">
                                      {row.monthlyEarnings > 0 ? '+' : ''}{formatCurrency(row.monthlyEarnings)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold text-blue-600">
                                      {formatCurrency(row.balance)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">
                                      {formatCurrency(row.accumulatedContributions)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-green-700">
                                      {formatCurrency(row.earnings)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          
                          {/* Resumo da Tabela */}
                          <div className="mt-4 grid grid-cols-3 gap-4 p-4 bg-blue-50 rounded-lg">
                            <div>
                              <p className="text-xs text-blue-700 mb-1">Total de Meses</p>
                              <p className="text-lg font-bold text-blue-900">{selectedProj.data.length - 1}</p>
                            </div>
                            <div>
                              <p className="text-xs text-blue-700 mb-1">Rendimento Médio/Mês</p>
                              <p className="text-lg font-bold text-blue-900">
                                {formatCurrency(
                                  selectedProj.data
                                    .filter(d => d.month > 0)
                                    .reduce((sum, d) => sum + d.monthlyEarnings, 0) / 
                                  (selectedProj.data.length - 1)
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-blue-700 mb-1">Saldo Final</p>
                              <p className="text-lg font-bold text-blue-900">
                                {formatCurrency(selectedProj.data[selectedProj.data.length - 1].balance)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {!selectedInvestmentForTable && (
                      <div className="text-center py-8 text-slate-400">
                        <Table className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Selecione um investimento para ver os detalhes mensais</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Informações Adicionais */}
        <div className="grid md:grid-cols-2 gap-4 mt-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
              <Info className="w-5 h-5" />
              Informações Importantes
            </h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Taxas baseadas no cenário de janeiro/2026 (Selic ~15%, CDI ~14,3-14,9%)</li>
              <li>• LCI/LCA são isentas de IR, por isso têm rentabilidade líquida superior</li>
              <li>• FGC garante até R$ 250k por CPF e instituição financeira</li>
              <li>• Rentabilidades passadas não garantem retornos futuros</li>
            </ul>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
            <h3 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              {retirementMode ? 'Dicas para Aposentadoria' : 'Dicas de Diversificação'}
            </h3>
            {retirementMode ? (
              <ul className="text-sm text-amber-800 space-y-1">
                <li>• Considere a inflação ao planejar sua renda futura</li>
                <li>• Diversifique entre renda fixa e variável para proteção</li>
                <li>• Revise seu plano anualmente e ajuste os aportes</li>
                <li>• Quanto mais cedo começar, menor o esforço mensal necessário</li>
              </ul>
            ) : (
              <ul className="text-sm text-amber-800 space-y-1">
                <li>• Diversifique em 3-4 emissores diferentes para maximizar proteção FGC</li>
                <li>• Mantenha uma reserva de emergência em investimentos líquidos</li>
                <li>• Considere seu perfil de risco ao escolher investimentos</li>
                <li>• Reavalie sua carteira periodicamente conforme a Selic muda</li>
              </ul>
            )}
          </div>
        </div>

        {/* Explicação do Modo Aposentadoria */}
        {retirementMode && (
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl p-6 mt-4">
            <h3 className="font-bold text-purple-900 mb-3 flex items-center gap-2">
              <Palmtree className="w-5 h-5" />
              Como funciona o cálculo de aposentadoria?
            </h3>
            <div className="text-sm text-purple-800 space-y-2">
              <p>
                O sistema calcula quanto você precisa acumular para receber uma renda mensal específica durante o período desejado, 
                considerando que o capital continuará rendendo durante a fase de retirada.
              </p>
              <p className="font-semibold">
                Exemplo: Se você quer receber {formatCurrency(desiredMonthlyIncome)}/mês por {retirementYears} anos, 
                o sistema calcula o capital necessário baseado na rentabilidade de cada investimento.
              </p>
              <p>
                <strong>Vantagem:</strong> Como o dinheiro continua rendendo enquanto você faz saques mensais, 
                você precisa acumular MENOS do que {formatCurrency(desiredMonthlyIncome * retirementYears * 12)} 
                (que seria o valor total sem considerar rendimentos).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancialProjectionSystem;