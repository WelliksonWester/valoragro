/** Gera um PDF a partir de um elemento da tela. As bibliotecas são carregadas só quando usadas. */
export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
  orientation: 'p' | 'l' = 'p',
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
  const pdf = new jsPDF(orientation, 'mm', 'a4');
  const margin = 10;
  const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
  const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;
  const ratio = canvas.width / canvas.height;
  let width = pageWidth;
  let height = width / ratio;
  if (height > pageHeight) {
    height = pageHeight;
    width = height * ratio;
  }
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (pageWidth - width) / 2 + margin, margin, width, height);
  pdf.save(filename);
}
