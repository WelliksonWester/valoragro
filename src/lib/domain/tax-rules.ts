import { percent, round2 } from './money';
import {
  FUNRURAL_VIGENCIAS,
  IBS_CBS_VIGENCIAS,
  REDUCAO_IN_NATURA,
  SUL_SUDESTE_SEM_ES,
  totalFunrural,
  vigenciaEm,
  type OpcaoFunrural,
  type TipoVendedor,
} from './tax-tables';
import type { TipoOperacao } from './fiscal-codes';

/** Dados que as regras de imposto precisam conhecer sobre a operação. */
export interface ContextoFiscal {
  dataOperacao: string;
  tipoOperacao: TipoOperacao;
  tipoVendedor: TipoVendedor;
  opcaoFunrural: OpcaoFunrural;
  contribuinteIbsCbs: boolean;
  estadoOrigem: string;
  estadoDestino: string;
  /** Valor da saca antes dos impostos, base de cálculo. */
  baseSaca: number;
}

export interface LinhaImposto {
  id: string;
  nome: string;
  aliquota: number;
  valorSaca: number;
  /** false quando o valor só aparece na nota e não reduz o preço pago. */
  deduzDoPreco: boolean;
  observacao?: string;
  /** Motivo curto quando o imposto não incide, para listas resumidas. */
  motivoNaoIncide?: string;
}

/**
 * Cada imposto é uma estratégia independente (padrão Strategy).
 * Para incluir um tributo novo basta criar outra classe e registrá-la no motor.
 */
export interface RegraImposto {
  calcular(ctx: ContextoFiscal): LinhaImposto;
}

export class FunruralRule implements RegraImposto {
  calcular(ctx: ContextoFiscal): LinhaImposto {
    const base = { id: 'funrural', nome: 'Funrural', deduzDoPreco: true } as const;

    if (ctx.tipoVendedor === 'Comerciante') {
      return { ...base, aliquota: 0, valorSaca: 0, observacao: 'Não incide na revenda por comerciante.', motivoNaoIncide: 'revenda por comerciante' };
    }

    const vigencia = vigenciaEm(FUNRURAL_VIGENCIAS, ctx.dataOperacao);
    const pf = ctx.tipoVendedor === 'Produtor Rural PF';
    const composicao = pf ? vigencia.pf : vigencia.pj;

    let aliquota: number;
    let observacao: string;
    if (ctx.opcaoFunrural === 'Faturamento') {
      aliquota = totalFunrural(composicao);
      observacao = `Inclui RAT e Senar. ${vigencia.fonte}.`;
    } else if (pf) {
      // Na opção pela folha, a PF continua pagando o Senar sobre a comercialização.
      aliquota = composicao.senar;
      observacao = 'Opção pela folha: só o Senar incide sobre a venda.';
    } else {
      aliquota = 0;
      observacao = 'Opção pela folha: PJ recolhe tudo sobre a folha de pagamento.';
      return { ...base, aliquota, valorSaca: 0, observacao, motivoNaoIncide: 'PJ com opção pela folha' };
    }

    return { ...base, aliquota, valorSaca: round2(percent(ctx.baseSaca, aliquota)), observacao };
  }
}

export class IcmsInterestadualRule implements RegraImposto {
  static aliquota(origem: string, destino: string): number {
    if (origem === destino) return 0;
    const origemSulSudeste = (SUL_SUDESTE_SEM_ES as readonly string[]).includes(origem);
    const destinoSulSudeste = (SUL_SUDESTE_SEM_ES as readonly string[]).includes(destino);
    if (origemSulSudeste && !destinoSulSudeste) return 7;
    return 12;
  }

  calcular(ctx: ContextoFiscal): LinhaImposto {
    const base = { id: 'icms', nome: 'ICMS', deduzDoPreco: true } as const;
    if (ctx.tipoOperacao === 'Intraestadual') {
      return { ...base, aliquota: 0, valorSaca: 0, observacao: 'Operação interna com ICMS diferido.', motivoNaoIncide: 'diferido na operação interna' };
    }
    const aliquota = IcmsInterestadualRule.aliquota(ctx.estadoOrigem, ctx.estadoDestino);
    return { ...base, aliquota, valorSaca: round2(percent(ctx.baseSaca, aliquota)) };
  }
}

export class IbsCbsRule implements RegraImposto {
  calcular(ctx: ContextoFiscal): LinhaImposto {
    const vigencia = vigenciaEm(IBS_CBS_VIGENCIAS, ctx.dataOperacao);
    const base = { id: 'ibs-cbs', nome: 'IBS + CBS', deduzDoPreco: !vigencia.apenasInformativo } as const;

    if (vigencia.cbs + vigencia.ibs === 0) {
      return { ...base, aliquota: 0, valorSaca: 0, observacao: 'Ainda não vigente nesta data.', motivoNaoIncide: 'ainda não vigente nesta data' };
    }

    const vendedorProdutor = ctx.tipoVendedor !== 'Comerciante';
    if (vendedorProdutor && !ctx.contribuinteIbsCbs) {
      return {
        ...base,
        aliquota: 0,
        valorSaca: 0,
        observacao: 'Produtor não contribuinte: nota sem destaque, comprador apura crédito presumido.',
        motivoNaoIncide: 'produtor não contribuinte, você apura crédito presumido',
      };
    }

    const cheia = vigencia.cbs + vigencia.ibs;
    const aliquota = round2(cheia * (1 - REDUCAO_IN_NATURA / 100));
    return {
      ...base,
      aliquota,
      valorSaca: round2(percent(ctx.baseSaca, aliquota)),
      observacao: vigencia.apenasInformativo
        ? `${vigencia.fonte}: destacado na NF-e e compensado, não reduz o preço.`
        : vigencia.fonte,
    };
  }
}

export const REGRAS_PADRAO: readonly RegraImposto[] = [
  new FunruralRule(),
  new IcmsInterestadualRule(),
  new IbsCbsRule(),
];
