/**
 * Fases da campanha (spec 007), uma por nó de fase do mapa-múndi (spec 006), e fases de teste, acessíveis pela
 * base de campo (lista provisória da spec 004, útil para o professor).
 */
export const FASES_CAMPANHA = [
  '1-1',
  '1-2',
  '1-3',
  '1-4',
  '1-5',
  '1-B',
  '2-1',
  '2-2',
  '2-3',
  '2-4',
  '2-5',
  '2-B',
] as const;

export const FASES_DISPONIVEIS = [
  'teste-001',
  'teste-002',
  'teste-003',
  'teste-004',
  'teste-005',
  'teste-006',
] as const;

/** Arquivos de fase que as cenas carregam para mostrar nomes e recordes. */
export const FASES_CONHECIDAS = [...FASES_CAMPANHA, ...FASES_DISPONIVEIS] as const;
