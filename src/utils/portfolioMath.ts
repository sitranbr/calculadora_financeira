import { InvestmentAsset, Portfolio, PortfolioItem } from '../types';
import { INVESTMENTS } from './scenarios';

/**
 * Converte uma Carteira (Lista de Ativos + Pesos) em um "Ativo Virtual"
 * Calcula a média ponderada de retorno e imposto.
 * 
 * @param customAssetsLookup Dicionário opcional de ativos personalizados criados pelo usuário
 */
export const calculatePortfolioStats = (
  items: PortfolioItem[], 
  customName: string,
  color: string,
  customAssetsLookup: Record<string, InvestmentAsset> = {}
): Portfolio => {
  let weightedRate = 0;
  let weightedTax = 0;
  let totalWeight = 0;
  let hasInternational = false;
  
  // Cálculo de risco simplificado (score de 1 a 5)
  let riskScore = 0;
  const riskMap: Record<string, number> = {
    'Baixo': 1,
    'Baixo (EUA)': 1.5,
    'Baixo-Médio': 2,
    'Médio': 3,
    'Médio-Alto': 4,
    'Alto': 5
  };

  // Combina os investimentos padrão com os personalizados
  const allAvailableAssets = { ...INVESTMENTS, ...customAssetsLookup };

  items.forEach(item => {
    const asset = allAvailableAssets[item.assetId];
    if (asset) {
      const weightDec = item.weight / 100;
      weightedRate += asset.rate * weightDec;
      weightedTax += asset.tax * weightDec;
      totalWeight += item.weight;
      
      if (asset.isInternational) hasInternational = true;
      
      const rScore = riskMap[asset.risk] || 3;
      riskScore += rScore * weightDec;
    }
  });

  // Normalização caso os pesos não somem 100 (embora a UI deva impedir)
  if (totalWeight > 0 && totalWeight !== 100) {
    const factor = 100 / totalWeight;
    weightedRate *= factor;
    weightedTax *= factor;
    riskScore *= factor;
  }

  // Traduzir score de volta para string
  let calculatedRisk = 'Médio';
  if (riskScore < 1.5) calculatedRisk = 'Baixo';
  else if (riskScore < 2.5) calculatedRisk = 'Baixo-Médio';
  else if (riskScore < 3.5) calculatedRisk = 'Médio';
  else if (riskScore < 4.5) calculatedRisk = 'Médio-Alto';
  else calculatedRisk = 'Alto';

  return {
    id: `portfolio-${Math.random().toString(36).substr(2, 9)}`,
    name: customName,
    items,
    color,
    calculatedRate: Number(weightedRate.toFixed(2)),
    calculatedTax: Number(weightedTax.toFixed(2)),
    calculatedRisk,
    isInternationalMix: hasInternational
  };
};

/**
 * Helper para converter um Ativo Único em formato de Carteira (para unificar a lógica)
 */
export const assetToPortfolio = (asset: InvestmentAsset): Portfolio => {
  return {
    id: asset.id,
    name: asset.name,
    items: [{ assetId: asset.id, weight: 100 }],
    color: asset.color,
    calculatedRate: asset.rate,
    calculatedTax: asset.tax,
    calculatedRisk: asset.risk,
    isInternationalMix: asset.isInternational || false
  };
};
