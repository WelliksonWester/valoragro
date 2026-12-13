import { SACA_KG, type ResultadoSimulacao } from '@/lib/domain';
import type { CalculatorFormValues } from '@/lib/types';
import { formatCurrency, formatDateBR, formatNumber, formatPercent } from '@/lib/utils';
import { COR, cabecalho, faixaSecao, fill, ink, linhaCampos, novoPdf, rodape, stroke } from './pdf-kit';

export interface DadosNota {
  quantidadeKg: number;
  precoKg: number;
  valorTotal: number;
  icmsAliquota: number;
  icmsValor: number;
  baseIcms: number;
  ibsCbsAliquota: number;
  ibsCbsValor: number;
  funruralAliquota: number;
  funruralValor: number;
  observacoes: string[];
}

/** Valores da nota calculados uma vez e usados tanto na tela quanto no PDF. */
export function dadosNota(values: CalculatorFormValues, r: ResultadoSimulacao): DadosNota {
  const quantidadeKg = r.pesoCargaTon * 1000;
  const porKg = (valorSaca: number) => (valorSaca / SACA_KG) * quantidadeKg;
  const icms = r.impostos.find((i) => i.id === 'icms');
  const ibsCbs = r.impostos.find((i) => i.id === 'ibs-cbs');
  const funrural = r.impostos.find((i) => i.id === 'funrural');
  const produtor = values.tipoVendedor !== 'Comerciante';

  const observacoes: string[] = [];
  if (r.codigos.cst === '51') observacoes.push('ICMS diferido conforme legislação da UF de origem.');
  if (produtor && funrural && funrural.aliquota > 0) {
    observacoes.push(
      `Funrural/Senar de ${formatPercent(funrural.aliquota)} retido pelo adquirente (${formatCurrency(porKg(funrural.valorSaca))}).`,
    );
  }
  if (ibsCbs?.observacao) observacoes.push(ibsCbs.observacao);

  return {
    quantidadeKg,
    precoKg: r.precoNotaSaca / SACA_KG,
    valorTotal: r.valorNotaCarga,
    icmsAliquota: icms?.aliquota ?? 0,
    icmsValor: porKg(icms?.valorSaca ?? 0),
    baseIcms: icms && icms.aliquota > 0 ? r.valorNotaCarga : 0,
    ibsCbsAliquota: ibsCbs?.aliquota ?? 0,
    ibsCbsValor: porKg(ibsCbs?.valorSaca ?? 0),
    funruralAliquota: funrural?.aliquota ?? 0,
    funruralValor: porKg(funrural?.valorSaca ?? 0),
    observacoes,
  };
}

export const PENDENCIAS_VENDEDOR = 'Informar a CND do emitente, o recolhimento do FETHAB (MT) e se a soja é Intacta.';

export async function baixarModeloNota(values: CalculatorFormValues, r: ResultadoSimulacao) {
  const d = dadosNota(values, r);
  const doc = await novoPdf('p');
  const W = doc.internal.pageSize.getWidth();
  const x = 12;
  const L = W - 24;
  const produtor = values.tipoVendedor !== 'Comerciante';

  let y = cabecalho(
    doc,
    'Modelo de nota fiscal',
    `${values.identificacao || 'Carga de soja'}  |  ${formatDateBR(values.dataOperacao)}`,
  );

  doc.setFont('helvetica', 'normal').setFontSize(8.5);
  ink(doc, COR.folha);
  doc.text('Referência de preenchimento para o vendedor. Os campos em vermelho são completados com os dados dele.', x, y);
  y += 5;

  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'Natureza da operação', valor: r.codigos.naturezaOperacao, largura: 0.58 },
    { rotulo: 'CFOP', valor: r.codigos.cfop, largura: 0.14, destaque: true },
    { rotulo: 'Data de emissão', valor: formatDateBR(values.dataOperacao), largura: 0.28 },
  ]);

  y = faixaSecao(doc, x, y + 3, L, 'Emitente (vendedor)');
  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'Nome / razão social', valor: 'Nome do vendedor', largura: 0.5, preencher: true },
    { rotulo: produtor ? 'CPF / CNPJ' : 'CNPJ', valor: produtor ? '000.000.000-00' : '00.000.000/0000-00', largura: 0.3, preencher: true },
    { rotulo: 'UF', valor: values.estadoOrigem, largura: 0.2 },
  ]);
  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'Inscrição estadual', valor: 'Inscrição do vendedor', largura: 0.5, preencher: true },
    {
      rotulo: 'Contribuinte IBS/CBS',
      valor: values.contribuinteIbsCbs ? 'Sim' : 'Não (produtor não contribuinte)',
      largura: 0.5,
    },
  ]);

  y = faixaSecao(doc, x, y + 3, L, 'Destinatário (indústria)');
  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'Nome / razão social', valor: 'Razão social da indústria', largura: 0.5, preencher: true },
    { rotulo: 'CNPJ', valor: '00.000.000/0000-00', largura: 0.3, preencher: true },
    { rotulo: 'UF', valor: values.estadoDestino, largura: 0.2 },
  ]);

  // Tabela de produtos, com linhas vazias como no formulário da nota.
  y = faixaSecao(doc, x, y + 3, L, 'Dados do produto');
  const cols = [
    { t: 'Descrição', w: 0.2 },
    { t: 'NCM', w: 0.12 },
    { t: 'CST', w: 0.07 },
    { t: 'Un.', w: 0.06 },
    { t: 'Quantidade', w: 0.13 },
    { t: 'Valor unitário', w: 0.14 },
    { t: 'Valor total', w: 0.16 },
    { t: 'Alíq. ICMS', w: 0.12 },
  ];
  const linhaProduto = [
    'Soja em grãos',
    '1201.90.00',
    r.codigos.cst,
    'KG',
    formatNumber(d.quantidadeKg, 0),
    formatNumber(d.precoKg, 4),
    formatNumber(d.valorTotal),
    formatPercent(d.icmsAliquota),
  ];
  stroke(doc, COR.tinta);
  doc.setLineWidth(0.25);
  const hCab = 6;
  const hLin = 6.5;
  let cx = x;
  doc.setFont('helvetica', 'bold').setFontSize(6.5);
  ink(doc, COR.folha);
  for (const c of cols) {
    doc.rect(cx, y, L * c.w, hCab);
    doc.text(c.t.toUpperCase(), cx + (L * c.w) / 2, y + 4, { align: 'center' });
    cx += L * c.w;
  }
  y += hCab;
  for (let i = 0; i < 6; i++) {
    cx = x;
    if (i === 0) {
      fill(doc, [255, 255, 255]);
    }
    for (let j = 0; j < cols.length; j++) {
      const cw = L * cols[j].w;
      doc.rect(cx, y, cw, hLin);
      if (i === 0) {
        doc.setFont('helvetica', j === 6 ? 'bold' : 'normal').setFontSize(8.5);
        ink(doc, COR.tinta);
        doc.text(linhaProduto[j], j === 0 ? cx + 1.8 : cx + cw / 2, y + 4.4, { align: j === 0 ? 'left' : 'center' });
      }
      cx += cw;
    }
    y += hLin;
  }

  y = faixaSecao(doc, x, y + 3, L, 'Cálculo do imposto');
  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'Base de cálculo ICMS', valor: formatCurrency(d.baseIcms), largura: 0.25 },
    { rotulo: 'Valor do ICMS', valor: formatCurrency(d.icmsValor), largura: 0.25 },
    { rotulo: 'Valor total dos produtos', valor: formatCurrency(d.valorTotal), largura: 0.25 },
    { rotulo: 'Valor total da nota', valor: formatCurrency(d.valorTotal), largura: 0.25, destaque: true },
  ]);
  y = linhaCampos(doc, x, y, L, [
    { rotulo: 'CBS + IBS (alíquota)', valor: formatPercent(d.ibsCbsAliquota), largura: 0.25 },
    { rotulo: 'CBS + IBS (valor)', valor: formatCurrency(d.ibsCbsValor), largura: 0.25 },
    { rotulo: 'Funrural retido', valor: `${formatPercent(d.funruralAliquota)}  ${formatCurrency(d.funruralValor)}`, largura: 0.5 },
  ]);

  // Dados adicionais
  y = faixaSecao(doc, x, y + 3, L, 'Dados adicionais');
  const linhas = [...d.observacoes.map((t) => ({ t, red: false })), { t: PENDENCIAS_VENDEDOR, red: true }];
  const altura = 4 + linhas.length * 5;
  stroke(doc, COR.tinta);
  doc.rect(x, y, L, altura);
  doc.setFont('helvetica', 'normal').setFontSize(8.5);
  let ly = y + 5;
  for (const l of linhas) {
    ink(doc, l.red ? COR.preencher : COR.tinta);
    doc.text(doc.splitTextToSize(l.t, L - 4)[0], x + 2, ly);
    ly += 5;
  }
  y += altura;

  // Selo de modelo
  doc.setFont('helvetica', 'bold').setFontSize(8);
  ink(doc, COR.vagem);
  doc.text('MODELO DE PREENCHIMENTO, SEM VALOR FISCAL', W / 2, y + 8, { align: 'center' });

  rodape(doc, 'ValorAgro  |  Modelo de nota fiscal de venda de soja');
  doc.save('modelo-nota-fiscal.pdf');
}
