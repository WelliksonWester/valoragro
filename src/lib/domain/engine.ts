import { percent, round2, sacaToTon, tonToSaca } from './money';
import { codigosFiscais, type CodigosFiscais, type TipoOperacao } from './fiscal-codes';
import { REGRAS_PADRAO, type LinhaImposto, type RegraImposto } from './tax-rules';
import type { OpcaoFunrural, TipoVendedor } from './tax-tables';

export interface ParametrosIndustria {
  custoIndustria: number;
  taxaFinanceiraDiaria: number;
  rendimentoFarelo: number;
  rendimentoOleo: number;
  margemPadrao: number;
  comissaoPadrao: number;
  pesoCargaTon: number;
}

export interface DadosOperacao {
  dataOperacao: string;
  tipoOperacao: TipoOperacao;
  tipoVendedor: TipoVendedor;
  opcaoFunrural: OpcaoFunrural;
  contribuinteIbsCbs: boolean;
  estadoOrigem: string;
  estadoDestino: string;
  /** R$/t */
  precoFarelo: number;
  freteFarelo: number;
  precoOleo: number;
  freteOleo: number;
  /** % de ICMS que a indústria paga na venda do óleo */
  icmsOleo: number;
  diasFinanceiro: number;
  tipoFrete: 'CIF' | 'FOB';
  /** R$/t, só no CIF */
  freteSoja: number;
  /** R$/t */
  outrosCustos: number;
}

export interface Degrau {
  id: string;
  nome: string;
  /** Valor por saca. Negativo quando é desconto. */
  valorSaca: number;
}

export interface ResultadoSimulacao {
  codigos: CodigosFiscais;
  /** Valor do esmagamento antes dos custos (R$/t). */
  precoBaseTon: number;
  /** Do valor bruto ao preço líquido, na ordem do cálculo. */
  degraus: Degrau[];
  impostos: LinhaImposto[];
  precoBrutoSaca: number;
  /** Preço da nota: o que a indústria pode pagar antes dos impostos. */
  precoNotaSaca: number;
  impostosSaca: number;
  precoLiquidoSaca: number;
  precoLiquidoTon: number;
  pesoCargaTon: number;
  valorNotaCarga: number;
  precoLiquidoCarga: number;
}

/**
 * Motor de precificação da soja pelo esmagamento (farelo + óleo).
 * Não depende de React nem do Firebase, por isso é testado isoladamente.
 */
export class SoyPricingEngine {
  constructor(
    private readonly params: ParametrosIndustria,
    private readonly regras: readonly RegraImposto[] = REGRAS_PADRAO,
  ) {}

  /** Valor de 1 t de soja pelos subprodutos, já sem o frete deles (R$/t). */
  precoBase(d: Pick<DadosOperacao, 'precoFarelo' | 'freteFarelo' | 'precoOleo' | 'freteOleo'>): number {
    const farelo = (d.precoFarelo - d.freteFarelo) * this.params.rendimentoFarelo;
    const oleo = (d.precoOleo - d.freteOleo) * this.params.rendimentoOleo;
    return round2(farelo + oleo);
  }

  /** ICMS que a indústria paga ao vender o óleo, por tonelada de soja (R$/t). */
  custoIcmsOleo(d: Pick<DadosOperacao, 'precoOleo' | 'freteOleo' | 'icmsOleo'>): number {
    return round2(percent((d.precoOleo - d.freteOleo) * this.params.rendimentoOleo, d.icmsOleo));
  }

  /** Custo de carregar o pagamento por N dias (R$/t). */
  custoFinanceiro(precoBaseTon: number, dias: number): number {
    return round2(percent(precoBaseTon, dias * this.params.taxaFinanceiraDiaria));
  }

  simular(d: DadosOperacao): ResultadoSimulacao {
    const p = this.params;
    const precoBaseTon = this.precoBase(d);

    const precoBrutoSaca = tonToSaca(precoBaseTon);
    const custos: Degrau[] = [
      { id: 'frete', nome: 'Frete da soja', valorSaca: d.tipoFrete === 'CIF' ? tonToSaca(d.freteSoja) : 0 },
      { id: 'industria', nome: 'Custo industrial', valorSaca: tonToSaca(p.custoIndustria) },
      { id: 'icms-oleo', nome: 'ICMS do óleo', valorSaca: tonToSaca(this.custoIcmsOleo(d)) },
      { id: 'financeiro', nome: 'Custo financeiro', valorSaca: tonToSaca(this.custoFinanceiro(precoBaseTon, d.diasFinanceiro)) },
      { id: 'outros', nome: 'Classificação e outros', valorSaca: tonToSaca(d.outrosCustos) },
    ];
    const aposCustos = precoBrutoSaca - custos.reduce((s, c) => s + c.valorSaca, 0);

    const margem = percent(aposCustos, p.margemPadrao);
    const comissao = percent(aposCustos, p.comissaoPadrao);
    const precoNotaSaca = aposCustos - margem - comissao;

    const impostos = this.regras.map((regra) =>
      regra.calcular({ ...d, baseSaca: precoNotaSaca }),
    );
    const impostosSaca = impostos.filter((i) => i.deduzDoPreco).reduce((s, i) => s + i.valorSaca, 0);
    const precoLiquidoSaca = precoNotaSaca - impostosSaca;

    const desconto = (v: number) => (v === 0 ? 0 : -round2(v));
    const degraus: Degrau[] = [
      ...custos.map((c) => ({ ...c, valorSaca: desconto(c.valorSaca) })),
      { id: 'margem', nome: 'Margem', valorSaca: desconto(margem) },
      { id: 'comissao', nome: 'Comissão', valorSaca: desconto(comissao) },
      ...impostos
        .filter((i) => i.deduzDoPreco)
        .map((i) => ({ id: i.id, nome: i.nome, valorSaca: desconto(i.valorSaca) })),
    ];

    return {
      codigos: codigosFiscais(d.tipoOperacao, d.tipoVendedor),
      precoBaseTon,
      degraus,
      impostos,
      precoBrutoSaca: round2(precoBrutoSaca),
      precoNotaSaca: round2(precoNotaSaca),
      impostosSaca: round2(impostosSaca),
      precoLiquidoSaca: round2(precoLiquidoSaca),
      precoLiquidoTon: round2(sacaToTon(precoLiquidoSaca)),
      pesoCargaTon: p.pesoCargaTon,
      valorNotaCarga: round2(sacaToTon(precoNotaSaca) * p.pesoCargaTon),
      precoLiquidoCarga: round2(sacaToTon(precoLiquidoSaca) * p.pesoCargaTon),
    };
  }
}
