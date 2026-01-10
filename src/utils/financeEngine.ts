import { MonthlyDataPoint, WithdrawalDataPoint, SimulationConfig, InvestmentAsset } from '../types';

// Função auxiliar para calcular taxa efetiva em BRL
const calculateEffectiveBrlRate = (asset: InvestmentAsset, config: SimulationConfig): number => {
  if (!asset.isInternational) {
    return asset.rate;
  }

  // Para ativos internacionais:
  // (1 + Taxa_Ativo_USD) * (1 + Variacao_Cambio) - 1
  const assetRateDecimal = asset.rate / 100;
  const exchangeRateDecimal = config.exchangeRateAppreciation / 100;
  
  const effectiveRateDecimal = ((1 + assetRateDecimal) * (1 + exchangeRateDecimal)) - 1;
  
  return effectiveRateDecimal * 100;
};

export const calculateProjection = (
  asset: InvestmentAsset, 
  config: SimulationConfig,
  monthsLimit: number = 600
): MonthlyDataPoint[] => {
  // Usamos a taxa efetiva (convertida para BRL se for internacional)
  const effectiveAnnualRate = calculateEffectiveBrlRate(asset, config);
  const monthlyRate = (effectiveAnnualRate / 100) / 12;
  
  const monthlyInflation = (config.inflationRate / 100) / 12;
  // Taxa real mensal = (1 + nominal) / (1 + inflacao) - 1
  const realMonthlyRate = ((1 + monthlyRate) / (1 + monthlyInflation)) - 1;

  const taxRate = asset.tax / 100;
  
  let balance = config.initialAmount;
  let totalInvested = config.initialAmount;
  
  const projection: MonthlyDataPoint[] = [];
  const simulationMonths = 360; 

  for (let month = 0; month <= simulationMonths; month++) {
    let currentMonthContribution = 0;
    
    if (month === 0) {
      currentMonthContribution = config.initialAmount;
    } else {
      currentMonthContribution = config.monthlyContribution;
      
      const sporadic = config.sporadicContributions
        .filter(c => c.month === month)
        .reduce((sum, c) => sum + c.amount, 0);
      
      currentMonthContribution += sporadic;
      totalInvested += currentMonthContribution;
    }

    const earnings = balance - totalInvested;
    const realBalance = config.showRealReturns ? balance / Math.pow(1 + monthlyInflation, month) : balance;
    
    const previousBalance = month === 0 ? config.initialAmount : projection[month - 1].balance;
    const monthlyEarnings = month === 0 ? 0 : (balance - currentMonthContribution) - previousBalance;
    
    projection.push({
      month,
      balance: Math.round(balance),
      realBalance: Math.round(realBalance),
      invested: totalInvested,
      earnings: Math.round(earnings),
      netEarnings: Math.round(earnings * (1 - taxRate)),
      monthlyEarnings: Math.round(monthlyEarnings),
      monthlyContribution: month === 0 ? config.initialAmount : currentMonthContribution,
      accumulatedContributions: totalInvested,
      realMonthlyRate: month === 0 ? 0 : realMonthlyRate
    });

    if (month < simulationMonths) {
       balance = balance * (1 + monthlyRate);
       
       const nextMonth = month + 1;
       let nextContribution = config.monthlyContribution;
       const nextSporadic = config.sporadicContributions
         .filter(c => c.month === nextMonth)
         .reduce((sum, c) => sum + c.amount, 0);
       nextContribution += nextSporadic;

       balance = balance + nextContribution;
    }
  }

  return projection;
};

export const calculateRetirementNeeds = (
  monthlyIncome: number, // Valor Nominal no momento da aposentadoria
  years: number, 
  annualRate: number, 
  taxRate: number,
  preserveCapital: boolean,
  inflationRate: number, // Necessário para calcular taxa real
  isInternational?: boolean,
  exchangeAppreciation?: number
): number => {
  // Ajuste de taxa para BRL se for internacional
  let effectiveRate = annualRate;
  if (isInternational && exchangeAppreciation !== undefined) {
      const r = annualRate / 100;
      const e = exchangeAppreciation / 100;
      effectiveRate = (((1 + r) * (1 + e)) - 1) * 100;
  }

  const monthlyRate = (effectiveRate / 100) / 12;
  const monthlyInflation = (inflationRate / 100) / 12;
  const tax = taxRate / 100;
  
  // Taxa Líquida Nominal
  const monthlyNetRate = monthlyRate * (1 - tax);

  // IMPORTANTE: Para preservar o poder de compra, os saques devem crescer com a inflação.
  // Matematicamente, calcular o VP de uma anuidade crescente pela inflação descontada pela taxa nominal
  // é equivalente a calcular o VP de uma anuidade fixa descontada pela TAXA REAL.
  
  // Taxa Real Líquida = (1 + TaxaLiquida) / (1 + Inflacao) - 1
  const realMonthlyNetRate = ((1 + monthlyNetRate) / (1 + monthlyInflation)) - 1;

  if (realMonthlyNetRate <= 0) {
    // Se a taxa real for negativa ou zero, o cálculo de perpetuidade/anuidade explode ou é linear
    // Fallback simplificado: soma simples (muito conservador)
    return monthlyIncome * years * 12; 
  }

  if (preserveCapital) {
    // Perpetuidade com crescimento (Viver de Renda Real)
    // Capital = SaqueInicial / TaxaReal
    return Math.round(monthlyIncome / realMonthlyNetRate);
  }
  
  const months = years * 12;
  // Fórmula do Valor Presente de Anuidade (usando Taxa Real para garantir saques crescentes)
  const requiredCapital = monthlyIncome * ((1 - Math.pow(1 + realMonthlyNetRate, -months)) / realMonthlyNetRate);
  
  return Math.round(requiredCapital);
};

export const calculateRetirementWithdrawalProjection = (
  annualRate: number, 
  taxRate: number,
  requiredCapital: number, 
  initialMonthlyIncome: number, // Renda inicial desejada (já ajustada para o futuro se necessário)
  years: number,
  inflationRate: number,
  isInternational?: boolean,
  exchangeAppreciation?: number
): WithdrawalDataPoint[] => {
  
  let effectiveRate = annualRate;
  if (isInternational && exchangeAppreciation !== undefined) {
      const r = annualRate / 100;
      const e = exchangeAppreciation / 100;
      effectiveRate = (((1 + r) * (1 + e)) - 1) * 100;
  }

  const months = years * 12;
  const monthlyRate = (effectiveRate / 100) / 12;
  const tax = taxRate / 100;
  const monthlyInflation = (inflationRate / 100) / 12;
  
  let currentBalance = requiredCapital;
  // O saque inicial começa no valor estipulado
  let currentWithdrawal = initialMonthlyIncome;

  const withdrawalData: WithdrawalDataPoint[] = [];

  for (let month = 1; month <= months; month++) {
    const initialBalance = currentBalance;
    const grossEarnings = initialBalance * monthlyRate;
    const taxAmount = grossEarnings * tax;
    const netEarnings = grossEarnings - taxAmount;
    
    // Taxa Real Líquida do mês
    const monthlyNetRate = netEarnings / (initialBalance || 1); // evita div por 0
    const realMonthlyRate = ((1 + monthlyNetRate) / (1 + monthlyInflation)) - 1;
    
    // O saque acontece.
    let finalBalance = initialBalance + netEarnings - currentWithdrawal;
    
    if (finalBalance < 0) finalBalance = 0;

    withdrawalData.push({
      month,
      initialBalance: Math.round(initialBalance),
      withdrawal: Math.round(currentWithdrawal),
      earnings: Math.round(netEarnings),
      finalBalance: Math.round(finalBalance),
      realMonthlyRate
    });

    currentBalance = finalBalance;
    
    // Atualiza o valor do saque para o próximo mês corrigindo pela inflação
    // Isso garante a preservação do poder de compra durante a fase de usufruto
    currentWithdrawal = currentWithdrawal * (1 + monthlyInflation);

    if (currentBalance <= 0) break;
  }

  return withdrawalData;
};

export const calculateTimeAndCapital = (
  asset: InvestmentAsset,
  config: SimulationConfig
) => {
  const effectiveAnnualRate = calculateEffectiveBrlRate(asset, config);
  const monthlyRate = (effectiveAnnualRate / 100) / 12;
  const monthlyInflation = (config.inflationRate / 100) / 12;
  
  let balance = config.initialAmount;
  let months = 0;
  
  // Limite de segurança para o loop
  while (months < 720) { // 60 anos
    if (config.retirementMode) {
      // Ajuste da Renda Desejada para o Futuro (Poder de Compra)
      // Se eu quero R$ 5.000 de poder de compra hoje, daqui a X meses precisarei de R$ 5.000 * (1+inf)^X
      const futureMonthlyIncome = config.desiredMonthlyIncome * Math.pow(1 + monthlyInflation, months);

      const requiredCapital = calculateRetirementNeeds(
        futureMonthlyIncome, 
        config.retirementYears, 
        asset.rate, 
        asset.tax,
        config.preserveCapital,
        config.inflationRate, // Passamos inflação para usar Taxa Real
        asset.isInternational,
        config.exchangeRateAppreciation
      );
      
      if (balance >= requiredCapital) {
        return {
          monthsToAccumulate: months,
          requiredCapital,
          balance: Math.round(balance),
          futureMonthlyIncome: Math.round(futureMonthlyIncome) // Retornamos a renda nominal futura
        };
      }
    } else {
      if (balance >= config.targetAmount) {
        return {
          monthsToAccumulate: months,
          requiredCapital: config.targetAmount,
          balance: Math.round(balance),
          futureMonthlyIncome: 0
        };
      }
    }
    
    months++;
    
    let currentContribution = config.monthlyContribution;
    const sporadic = config.sporadicContributions
        .filter(c => c.month === months)
        .reduce((sum, c) => sum + c.amount, 0);
    currentContribution += sporadic;

    balance = balance * (1 + monthlyRate) + currentContribution;
  }
  
  return null;
};
