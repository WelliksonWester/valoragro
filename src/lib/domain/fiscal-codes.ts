import type { TipoVendedor } from './tax-tables';

export type TipoOperacao = 'Intraestadual' | 'Interestadual';

export interface CodigosFiscais {
  cfop: string;
  cst: string;
  descricaoCst: string;
  naturezaOperacao: string;
}

/**
 * CFOP e CST da venda de soja em grão.
 *
 * - Dentro do estado a soja costuma sair com ICMS diferido (CST 51).
 * - Entre estados sai tributada (CST 00) com 7% ou 12%.
 *
 * Confira sempre com a legislação da UF de origem: há estados com regras próprias.
 */
export function codigosFiscais(tipoOperacao: TipoOperacao, tipoVendedor: TipoVendedor): CodigosFiscais {
  const producaoPropria = tipoVendedor !== 'Comerciante';
  if (tipoOperacao === 'Intraestadual') {
    return {
      cfop: producaoPropria ? '5101' : '5102',
      cst: '51',
      descricaoCst: 'Diferimento',
      naturezaOperacao: producaoPropria ? 'Venda de produção do estabelecimento' : 'Venda de mercadoria adquirida',
    };
  }
  return {
    cfop: producaoPropria ? '6101' : '6102',
    cst: '00',
    descricaoCst: 'Tributada integralmente',
    naturezaOperacao: producaoPropria
      ? 'Venda de produção do estabelecimento para outra UF'
      : 'Venda de mercadoria adquirida para outra UF',
  };
}
