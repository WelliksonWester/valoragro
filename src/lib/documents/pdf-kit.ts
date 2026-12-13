import type { jsPDF } from 'jspdf';

/** Cores da marca em RGB, iguais às da interface. */
export const COR = {
  campo: [30, 59, 47] as const,
  vagem: [184, 137, 43] as const,
  vagemClaro: [245, 235, 211] as const,
  tinta: [24, 33, 28] as const,
  folha: [91, 107, 98] as const,
  linha: [190, 198, 190] as const,
  fundo: [244, 246, 241] as const,
  preencher: [180, 40, 40] as const,
};

type RGB = readonly [number, number, number];
export const fill = (doc: jsPDF, c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
export const stroke = (doc: jsPDF, c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
export const ink = (doc: jsPDF, c: RGB) => doc.setTextColor(c[0], c[1], c[2]);

export async function novoPdf(orientation: 'p' | 'l' = 'p') {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  doc.setLineHeightFactor(1.3);
  return doc;
}

/** Marca: vagem de soja com três grãos, desenhada em vetor. */
export function desenharLogo(doc: jsPDF, x: number, y: number, size: number) {
  const s = size / 32;
  fill(doc, COR.vagem);
  doc.roundedRect(x, y, size, size, 7 * s, 7 * s, 'F');
  fill(doc, COR.campo);
  // Vagem aproximada por um losango curvo.
  doc.lines(
    [
      [2.5 * s, -8 * s, 9.5 * s, -14 * s, 17 * s, -14.5 * s],
      [-0.6 * s, 8 * s, -7.6 * s, 14.6 * s, -17 * s, 14.5 * s],
    ],
    x + 7.5 * s,
    y + 22.5 * s,
    [1, 1],
    'F',
    true,
  );
  fill(doc, COR.vagemClaro);
  doc.circle(x + 12.6 * s, y + 19.2 * s, 2 * s, 'F');
  doc.circle(x + 16.6 * s, y + 15.6 * s, 2 * s, 'F');
  doc.circle(x + 20.4 * s, y + 12.2 * s, 1.8 * s, 'F');
}

/** Cabeçalho com faixa verde, logo, título e subtítulo. Retorna o y onde o conteúdo começa. */
export function cabecalho(doc: jsPDF, titulo: string, subtitulo: string): number {
  const w = doc.internal.pageSize.getWidth();
  fill(doc, COR.campo);
  doc.rect(0, 0, w, 26, 'F');
  desenharLogo(doc, 12, 6, 14);
  ink(doc, [255, 255, 255]);
  doc.setFont('helvetica', 'bold').setFontSize(15);
  doc.text(titulo, 31, 12.5);
  doc.setFont('helvetica', 'normal').setFontSize(9);
  ink(doc, [214, 224, 216]);
  doc.text(subtitulo, 31, 18.5);
  doc.setFont('helvetica', 'bold').setFontSize(10);
  ink(doc, COR.vagemClaro);
  doc.text('ValorAgro', w - 12, 12.5, { align: 'right' });
  return 34;
}

export function rodape(doc: jsPDF, texto: string) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  stroke(doc, COR.linha);
  doc.setLineWidth(0.2);
  doc.line(12, h - 12, w - 12, h - 12);
  doc.setFont('helvetica', 'normal').setFontSize(7.5);
  ink(doc, COR.folha);
  doc.text(texto, 12, h - 7.5);
  doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')}`, w - 12, h - 7.5, { align: 'right' });
}

export interface CampoNota {
  rotulo: string;
  valor?: string;
  /** Fração da largura da linha. */
  largura: number;
  preencher?: boolean;
  destaque?: boolean;
}

/** Uma linha de caixas no estilo DANFE: rótulo pequeno em cima e valor embaixo. */
export function linhaCampos(doc: jsPDF, x: number, y: number, larguraTotal: number, campos: CampoNota[], altura = 11) {
  let cx = x;
  stroke(doc, COR.tinta);
  doc.setLineWidth(0.25);
  for (const c of campos) {
    const cw = larguraTotal * c.largura;
    if (c.destaque) {
      fill(doc, COR.vagemClaro);
      doc.rect(cx, y, cw, altura, 'FD');
    } else {
      doc.rect(cx, y, cw, altura);
    }
    doc.setFont('helvetica', 'bold').setFontSize(6);
    ink(doc, COR.folha);
    doc.text(c.rotulo.toUpperCase(), cx + 1.8, y + 3.4);
    doc.setFont('helvetica', c.destaque ? 'bold' : 'normal').setFontSize(9);
    ink(doc, c.preencher ? COR.preencher : COR.tinta);
    const valor = doc.splitTextToSize(c.valor ?? '', cw - 3.6)[0] ?? '';
    doc.text(valor, cx + 1.8, y + altura - 2.6);
    cx += cw;
  }
  return y + altura;
}

/** Faixa cinza com o nome de um bloco da nota. */
export function faixaSecao(doc: jsPDF, x: number, y: number, largura: number, titulo: string) {
  fill(doc, COR.fundo);
  stroke(doc, COR.tinta);
  doc.setLineWidth(0.25);
  doc.rect(x, y, largura, 5.5, 'FD');
  doc.setFont('helvetica', 'bold').setFontSize(7);
  ink(doc, COR.campo);
  doc.text(titulo.toUpperCase(), x + largura / 2, y + 3.8, { align: 'center' });
  return y + 5.5;
}
