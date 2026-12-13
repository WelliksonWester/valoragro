import { COR, cabecalho, fill, ink, novoPdf, rodape, stroke } from './pdf-kit';

export const PASSOS_FATURAMENTO = (cfop: string) => [
  { titulo: 'Emitir a nota', texto: `O vendedor emite a nota fiscal com CFOP ${cfop}, seguindo o modelo de nota enviado.` },
  {
    titulo: 'Enviar os documentos',
    texto: 'Manda por e-mail ao faturamento, com a transportadora em cópia, os documentos da lista ao lado.',
  },
  { titulo: 'Usar o assunto padrão', texto: 'NF 0000 – VENDEDOR – PLACA ABC1D23' },
  {
    titulo: 'Receber a nota de entrada',
    texto: 'O faturamento emite a nota de entrada e responde no mesmo e-mail com DANFE e XML.',
  },
  { titulo: 'Manifestar e emitir o CT-e', texto: 'A transportadora manifesta a nota e envia o CT-e com o XML.' },
];

export const DOCUMENTOS_FATURAMENTO = [
  'Nota fiscal eletrônica (PDF)',
  'Arquivo XML da nota',
  'Ticket de pesagem',
  'Ordem de carregamento',
  'Laudo de classificação',
];

export async function baixarInstrucao(cfop: string, identificacao: string) {
  const doc = await novoPdf('p');
  const W = doc.internal.pageSize.getWidth();
  const x = 14;
  let y = cabecalho(doc, 'Instrução de faturamento', identificacao || 'Venda de soja em grãos');

  // Passos numerados, à esquerda
  const colW = 112;
  doc.setFont('helvetica', 'bold').setFontSize(12);
  ink(doc, COR.tinta);
  doc.text('Passo a passo', x, y + 4);
  y += 12;
  PASSOS_FATURAMENTO(cfop).forEach((p, i) => {
    fill(doc, COR.campo);
    doc.circle(x + 4, y + 1, 4, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(10);
    ink(doc, [255, 255, 255]);
    doc.text(String(i + 1), x + 4, y + 2.4, { align: 'center' });
    ink(doc, COR.tinta);
    doc.setFontSize(10);
    doc.text(p.titulo, x + 12, y + 2);
    doc.setFont(i === 2 ? 'courier' : 'helvetica', 'normal').setFontSize(9);
    ink(doc, COR.folha);
    const linhas = doc.splitTextToSize(p.texto, colW - 12);
    doc.text(linhas, x + 12, y + 7);
    y += 9 + linhas.length * 4.6 + 4;
  });

  // Lista de documentos, à direita
  const bx = x + colW + 6;
  const bw = W - bx - 14;
  const by = 46;
  const bh = 12 + DOCUMENTOS_FATURAMENTO.length * 8;
  fill(doc, COR.vagemClaro);
  doc.roundedRect(bx, by, bw, bh, 2, 2, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(10);
  ink(doc, COR.campo);
  doc.text('Documentos do e-mail', bx + 5, by + 8);
  doc.setFont('helvetica', 'normal').setFontSize(9);
  ink(doc, COR.tinta);
  DOCUMENTOS_FATURAMENTO.forEach((d, i) => {
    const iy = by + 16 + i * 8;
    stroke(doc, COR.campo);
    doc.setLineWidth(0.35);
    doc.rect(bx + 5, iy - 3, 3.2, 3.2);
    doc.text(d, bx + 11, iy - 0.3);
  });

  // Horário
  y = Math.max(y, by + bh) + 6;
  stroke(doc, COR.linha);
  doc.setLineWidth(0.2);
  doc.line(x, y, W - 14, y);
  doc.setFont('helvetica', 'bold').setFontSize(10);
  ink(doc, COR.tinta);
  doc.text('Horário da troca de notas', x, y + 8);
  doc.setFont('helvetica', 'normal').setFontSize(9);
  ink(doc, COR.folha);
  doc.text(
    'Segunda a sexta, das 7h30 às 17h. Para plantões de fim de semana, fale com o responsável pelo faturamento da sua unidade.',
    x,
    y + 14,
    { maxWidth: W - 28 },
  );

  rodape(doc, 'ValorAgro  |  Instrução de faturamento');
  doc.save('instrucao-faturamento.pdf');
}
