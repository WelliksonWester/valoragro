import { describe, expect, it } from 'vitest';
import { SoyPricingEngine, type DadosOperacao, type ParametrosIndustria } from './engine';
import { codigosFiscais } from './fiscal-codes';
import { FunruralRule, IbsCbsRule, IcmsInterestadualRule, type ContextoFiscal } from './tax-rules';
import { round2, sacaToTon, tonToSaca } from './money';

const params: ParametrosIndustria = {
  custoIndustria: 250,
  taxaFinanceiraDiaria: 0.0833,
  rendimentoFarelo: 0.76,
  rendimentoOleo: 0.185,
  margemPadrao: 0,
  comissaoPadrao: 0,
  pesoCargaTon: 37,
};

const operacao: DadosOperacao = {
  dataOperacao: '2026-12-01',
  tipoOperacao: 'Intraestadual',
  tipoVendedor: 'Produtor Rural PF',
  opcaoFunrural: 'Faturamento',
  contribuinteIbsCbs: false,
  estadoOrigem: 'MT',
  estadoDestino: 'MT',
  precoFarelo: 1800,
  freteFarelo: 150,
  precoOleo: 6200,
  freteOleo: 180,
  icmsOleo: 12,
  diasFinanceiro: 30,
  tipoFrete: 'CIF',
  freteSoja: 90,
  outrosCustos: 10,
};

const ctx = (over: Partial<ContextoFiscal>): ContextoFiscal => ({
  dataOperacao: '2026-12-01',
  tipoOperacao: 'Intraestadual',
  tipoVendedor: 'Produtor Rural PF',
  opcaoFunrural: 'Faturamento',
  contribuinteIbsCbs: false,
  estadoOrigem: 'MT',
  estadoDestino: 'MT',
  baseSaca: 100,
  ...over,
});

describe('conversões', () => {
  it('converte tonelada em saca de 60 kg e volta', () => {
    expect(tonToSaca(1000)).toBe(60);
    expect(sacaToTon(60)).toBe(1000);
  });
  it('arredonda centavos sem erro de ponto flutuante', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });
});

describe('preço base do esmagamento', () => {
  const engine = new SoyPricingEngine(params);
  it('soma farelo e óleo pelo rendimento, já sem frete', () => {
    // (1800-150)*0,76 + (6200-180)*0,185 = 1254 + 1113,70
    expect(engine.precoBase(operacao)).toBe(2367.7);
  });
  it('calcula o ICMS do óleo sobre a parte do óleo', () => {
    expect(engine.custoIcmsOleo(operacao)).toBe(133.64);
  });
  it('calcula o custo financeiro pelos dias', () => {
    expect(engine.custoFinanceiro(1000, 30)).toBe(24.99);
  });
});

describe('Funrural por vigência', () => {
  const regra = new FunruralRule();
  it.each([
    ['2025-06-10', 'Produtor Rural PF', 1.5],
    ['2026-03-31', 'Produtor Rural PF', 1.5],
    ['2026-04-01', 'Produtor Rural PF', 1.63],
    ['2027-03-01', 'Produtor Rural PF', 1.76],
    ['2025-06-10', 'Produtor Rural PJ', 2.05],
    ['2026-04-01', 'Produtor Rural PJ', 2.23],
    ['2027-03-01', 'Produtor Rural PJ', 2.41],
  ] as const)('em %s, %s paga %s%%', (data, vendedor, aliquota) => {
    expect(regra.calcular(ctx({ dataOperacao: data, tipoVendedor: vendedor })).aliquota).toBe(aliquota);
  });
  it('na opção pela folha a PF paga só o Senar', () => {
    expect(regra.calcular(ctx({ opcaoFunrural: 'Folha' })).aliquota).toBe(0.2);
  });
  it('na opção pela folha a PJ não paga nada sobre a venda', () => {
    expect(regra.calcular(ctx({ opcaoFunrural: 'Folha', tipoVendedor: 'Produtor Rural PJ' })).aliquota).toBe(0);
  });
  it('não incide para comerciante', () => {
    expect(regra.calcular(ctx({ tipoVendedor: 'Comerciante' })).valorSaca).toBe(0);
  });
});

describe('ICMS interestadual', () => {
  it.each([
    ['MT', 'MT', 0],
    ['PR', 'MT', 7],
    ['SP', 'BA', 7],
    ['SP', 'ES', 7],
    ['MT', 'SP', 12],
    ['PR', 'SP', 12],
    ['GO', 'MT', 12],
  ])('%s para %s: %s%%', (origem, destino, aliquota) => {
    expect(IcmsInterestadualRule.aliquota(origem, destino)).toBe(aliquota);
  });
  it('não cobra na operação interna (diferimento)', () => {
    const linha = new IcmsInterestadualRule().calcular(ctx({ estadoOrigem: 'PR', estadoDestino: 'MT' }));
    expect(linha.valorSaca).toBe(0);
  });
});

describe('IBS e CBS', () => {
  const regra = new IbsCbsRule();
  it('não existe antes de 2026', () => {
    expect(regra.calcular(ctx({ dataOperacao: '2025-12-31', contribuinteIbsCbs: true })).aliquota).toBe(0);
  });
  it('produtor não contribuinte emite nota sem destaque', () => {
    expect(regra.calcular(ctx({})).valorSaca).toBe(0);
  });
  it('contribuinte destaca 1% com redução de 60% em 2026, sem reduzir o preço', () => {
    const linha = regra.calcular(ctx({ contribuinteIbsCbs: true }));
    expect(linha.aliquota).toBe(0.4);
    expect(linha.valorSaca).toBe(0.4);
    expect(linha.deduzDoPreco).toBe(false);
  });
  it('comerciante sempre destaca', () => {
    expect(regra.calcular(ctx({ tipoVendedor: 'Comerciante' })).aliquota).toBe(0.4);
  });
});

describe('CFOP e CST', () => {
  it('venda interna do produtor sai com diferimento', () => {
    expect(codigosFiscais('Intraestadual', 'Produtor Rural PF')).toMatchObject({ cfop: '5101', cst: '51' });
  });
  it('venda para outra UF do comerciante sai tributada', () => {
    expect(codigosFiscais('Interestadual', 'Comerciante')).toMatchObject({ cfop: '6102', cst: '00' });
  });
});

describe('simulação completa', () => {
  const engine = new SoyPricingEngine(params);
  const r = engine.simular(operacao);

  it('fecha a conta: bruto + descontos = líquido', () => {
    const soma = r.precoBrutoSaca + r.degraus.reduce((s, d) => s + d.valorSaca, 0);
    expect(round2(soma)).toBeCloseTo(r.precoLiquidoSaca, 1);
  });
  it('usa o peso da carga das configurações', () => {
    expect(r.pesoCargaTon).toBe(37);
    expect(r.precoLiquidoCarga).toBeCloseTo(r.precoLiquidoTon * 37, 0);
  });
  it('aplica o Funrural vigente sobre o preço da nota', () => {
    const funrural = r.impostos.find((i) => i.id === 'funrural')!;
    expect(funrural.aliquota).toBe(1.63);
    expect(funrural.valorSaca).toBe(round2(r.precoNotaSaca * 0.0163));
  });
  it('dá o mesmo resultado que a versão 1 para uma operação de 2026', () => {
    // Fórmula original do soy-service.ts (v1), com Funrural 1,63% e ICMS 0.
    const tonSaca = (v: number) => (v / 1000) * 60;
    const base = 2367.7;
    const bruto1 =
      tonSaca(base) - tonSaca(90) - tonSaca(250) - tonSaca(133.64) - tonSaca(round2(base * 0.02499)) - tonSaca(10);
    const liquidoV1 = bruto1 - bruto1 * 0.0163;
    expect(r.precoLiquidoSaca).toBeCloseTo(liquidoV1, 1);
  });
  it('no FOB não desconta frete', () => {
    const fob = engine.simular({ ...operacao, tipoFrete: 'FOB' });
    expect(fob.degraus.find((d) => d.id === 'frete')!.valorSaca).toBe(0);
    expect(fob.precoLiquidoSaca).toBeGreaterThan(r.precoLiquidoSaca);
  });
  it('cobra ICMS de 12% de MT para SP', () => {
    const inter = engine.simular({ ...operacao, tipoOperacao: 'Interestadual', estadoDestino: 'SP' });
    expect(inter.impostos.find((i) => i.id === 'icms')!.aliquota).toBe(12);
    expect(inter.codigos.cst).toBe('00');
  });
});
