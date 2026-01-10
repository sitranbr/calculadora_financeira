import { InvestmentAsset, SimulationConfig } from '../types';

export const INVESTMENTS: Record<string, InvestmentAsset> = {
  tesouroSelic: {
    id: 'tesouroSelic',
    name: 'Tesouro Selic / CDB 100% CDI',
    rate: 12.0,
    tax: 17.5,
    color: '#10b981',
    risk: 'Baixo',
    liquidity: 'Alta',
    minInvestment: 100,
    fgc: true,
    type: 'pos_fixado'
  },
  cdb120: {
    id: 'cdb120',
    name: 'CDB 120% CDI',
    rate: 14.0,
    tax: 17.5,
    color: '#3b82f6',
    risk: 'Baixo-Médio',
    liquidity: 'Média',
    minInvestment: 1000,
    fgc: true,
    type: 'pos_fixado'
  },
  lci105: {
    id: 'lci105',
    name: 'LCI/LCA 105% CDI (Isento IR)',
    rate: 15.0,
    tax: 0,
    color: '#8b5cf6',
    risk: 'Baixo-Médio',
    liquidity: 'Baixa',
    minInvestment: 5000,
    fgc: true,
    type: 'isento'
  },
  tesouroIPCA: {
    id: 'tesouroIPCA',
    name: 'Tesouro IPCA+ (IPCA + 6,5%)',
    rate: 11.0,
    tax: 17.5,
    color: '#f59e0b',
    risk: 'Baixo',
    liquidity: 'Média',
    minInvestment: 30,
    fgc: false,
    type: 'ipca'
  },
  prefixado: {
    id: 'prefixado',
    name: 'Prefixado 14% a.a.',
    rate: 14.0,
    tax: 17.5,
    color: '#ec4899',
    risk: 'Médio',
    liquidity: 'Baixa',
    minInvestment: 1000,
    fgc: true,
    type: 'pre_fixado'
  },
  acoes: {
    id: 'acoes',
    name: 'Ações BR (Ibovespa est. 18%)',
    rate: 18.0,
    tax: 15.0,
    color: '#ef4444',
    risk: 'Alto',
    liquidity: 'Alta',
    minInvestment: 100,
    fgc: false,
    type: 'renda_variavel'
  },
  // Novos Investimentos em Dólar
  treasuryUS: {
    id: 'treasuryUS',
    name: 'Treasury Bonds (EUA - Dólar)',
    rate: 4.5, // Taxa em Dólar
    tax: 15.0, // IR ganho de capital exterior
    color: '#0ea5e9', // Sky blue
    risk: 'Baixo (EUA)',
    liquidity: 'Alta',
    minInvestment: 500,
    fgc: false,
    type: 'internacional',
    isInternational: true
  },
  sp500: {
    id: 'sp500',
    name: 'S&P 500 (Bolsa EUA - Dólar)',
    rate: 10.0, // Média histórica em Dólar
    tax: 15.0,
    color: '#1e3a8a', // Dark blue
    risk: 'Médio-Alto',
    liquidity: 'Alta',
    minInvestment: 500,
    fgc: false,
    type: 'internacional',
    isInternational: true
  }
};

export const DEFAULT_CONFIG: SimulationConfig = {
  initialAmount: 50000,
  monthlyContribution: 3000,
  targetAmount: 200000,
  inflationRate: 4.06,
  showRealReturns: false,
  retirementMode: false,
  desiredMonthlyIncome: 5000,
  retirementYears: 30,
  preserveCapital: false,
  sporadicContributions: [],
  exchangeRateAppreciation: 2.0 // Expectativa conservadora de alta do dólar
};
