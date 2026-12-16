// ============================================
// ScoreVision - Fábrica de provedores
// Troque SPORTS_PROVIDER para usar outra fonte
// (o restante do sistema não muda).
// ============================================

import { SportsProvider } from './types';
import { apiFootballProvider } from './apiFootballProvider';

export type { SportsProvider } from './types';
export * from './types';

const PROVEDOR_ATIVO = (process.env.SPORTS_PROVIDER || 'api-football').toLowerCase();

export function getProvider(): SportsProvider {
  switch (PROVEDOR_ATIVO) {
    case 'api-football':
    case 'apisports':
      return apiFootballProvider;
    default:
      throw new Error(`Provedor de dados não suportado: ${PROVEDOR_ATIVO}`);
  }
}
