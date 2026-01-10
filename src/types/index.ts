export type InvestmentType = 'pos_fixado' | 'pre_fixado' | 'ipca' | 'renda_variavel' | 'isento' | 'internacional';

export interface InvestmentAsset {
  id: string;
  name: string;
  rate: number; 
  tax: number; 
  color: string;
  risk: string;
  liquidity: string;
  minInvestment: number;
  fgc: boolean;
  type: InvestmentType;
  isInternational?: boolean; 
}

// --- NOVOS TIPOS PARA CARTEIRAS ---

export interface PortfolioItem {
  assetId: string;
  weight: number; // Porcentagem 0-100
}

export interface Portfolio {
  id: string;
  name: string;
  items: PortfolioItem[];
  color: string;
  // Propriedades calculadas (virtuais)
  calculatedRate: number;
  calculatedTax: number;
  calculatedRisk: string;
  isInternationalMix: boolean;
}

// ----------------------------------

export interface MonthlyDataPoint {
  month: number;
  balance: number;
  realBalance: number;
  invested: number;
  earnings: number;
  netEarnings: number;
  monthlyEarnings: number;
  monthlyContribution: number;
  accumulatedContributions: number;
  realMonthlyRate: number; 
}

export interface WithdrawalDataPoint {
  month: number;
  initialBalance: number;
  withdrawal: number;
  earnings: number;
  finalBalance: number;
  realMonthlyRate: number; 
}

// ProjectionResult agora pode vir de um Ativo Único ou de uma Carteira
export interface ProjectionResult {
  key: string;
  name: string;
  color: string;
  risk: string;
  rate: number; // Taxa efetiva usada
  tax: number; // Taxa de imposto média
  isInternational: boolean;
  
  data: MonthlyDataPoint[];
  monthsToTarget: number | null;
  requiredCapital: number | null;
  finalBalance: number | null;
  futureMonthlyIncome?: number;
}

export interface SporadicContribution {
  id: string;
  month: number;
  amount: number;
  label: string;
}

export interface SimulationConfig {
  initialAmount: number;
  monthlyContribution: number;
  targetAmount: number;
  inflationRate: number;
  showRealReturns: boolean;
  retirementMode: boolean;
  desiredMonthlyIncome: number;
  retirementYears: number;
  preserveCapital: boolean;
  sporadicContributions: SporadicContribution[];
  exchangeRateAppreciation: number; 
}
