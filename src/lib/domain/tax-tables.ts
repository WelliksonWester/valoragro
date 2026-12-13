/**
 * Tabelas de alíquotas com data de vigência.
 *
 * Em vez de guardar a alíquota como um número fixo, cada mudança de lei vira uma
 * linha nova com a data em que passa a valer. O cálculo escolhe a linha pela
 * data da operação, então simular uma venda de 2025 ou de 2027 dá o valor certo.
 */

export type TipoVendedor = 'Produtor Rural PF' | 'Produtor Rural PJ' | 'Comerciante';
export type OpcaoFunrural = 'Faturamento' | 'Folha';

export interface ComposicaoFunrural {
  previdencia: number;
  rat: number;
  senar: number;
}

export interface VigenciaFunrural {
  /** Primeiro dia em que a linha vale (AAAA-MM-DD). */
  inicio: string;
  pf: ComposicaoFunrural;
  pj: ComposicaoFunrural;
  fonte: string;
}

export const FUNRURAL_VIGENCIAS: readonly VigenciaFunrural[] = [
  {
    inicio: '2018-01-01',
    pf: { previdencia: 1.2, rat: 0.1, senar: 0.2 },
    pj: { previdencia: 1.7, rat: 0.1, senar: 0.25 },
    fonte: 'Lei 13.606/2018',
  },
  {
    inicio: '2026-04-01',
    pf: { previdencia: 1.32, rat: 0.11, senar: 0.2 },
    pj: { previdencia: 1.87, rat: 0.11, senar: 0.25 },
    fonte: 'Majoração vigente desde 01/04/2026',
  },
  {
    inicio: '2027-03-01',
    pf: { previdencia: 1.44, rat: 0.12, senar: 0.2 },
    pj: { previdencia: 2.04, rat: 0.12, senar: 0.25 },
    fonte: 'LC 239/2026 (conferir texto da lei)',
  },
];

export function totalFunrural(c: ComposicaoFunrural): number {
  return Math.round((c.previdencia + c.rat + c.senar) * 100) / 100;
}

/** Retorna a linha de vigência válida na data informada. */
export function vigenciaEm<T extends { inicio: string }>(tabela: readonly T[], data: string): T {
  const ordenada = [...tabela].sort((a, b) => a.inicio.localeCompare(b.inicio));
  let atual = ordenada[0];
  for (const linha of ordenada) {
    if (linha.inicio <= data) atual = linha;
  }
  return atual;
}

/**
 * IBS e CBS (reforma tributária, LC 214/2025).
 * 2026 é o ano de teste: as alíquotas são destacadas na NF-e mas compensadas com
 * PIS/Cofins, então não são custo. Para os anos seguintes as alíquotas de
 * referência ainda dependem de definição do Senado; o usuário informa nas
 * configurações em vez de o sistema inventar um número.
 */
export interface VigenciaIbsCbs {
  inicio: string;
  cbs: number;
  ibs: number;
  /** Em 2026 o valor é só informativo, não reduz o preço. */
  apenasInformativo: boolean;
  fonte: string;
}

export const IBS_CBS_VIGENCIAS: readonly VigenciaIbsCbs[] = [
  { inicio: '2000-01-01', cbs: 0, ibs: 0, apenasInformativo: true, fonte: 'Antes da reforma' },
  { inicio: '2026-01-01', cbs: 0.9, ibs: 0.1, apenasInformativo: true, fonte: 'LC 214/2025, ano de teste' },
];

/** Produtos agropecuários in natura têm redução de 60% nas alíquotas de IBS/CBS. */
export const REDUCAO_IN_NATURA = 60;

/** Abaixo deste faturamento anual o produtor rural não é contribuinte de IBS/CBS (art. 164). */
export const LIMITE_PRODUTOR_NAO_CONTRIBUINTE = 3_600_000;

/** UFs do Sul e Sudeste, exceto o Espírito Santo, para a regra de 7% do ICMS interestadual. */
export const SUL_SUDESTE_SEM_ES = ['PR', 'RS', 'SC', 'SP', 'RJ', 'MG'] as const;
