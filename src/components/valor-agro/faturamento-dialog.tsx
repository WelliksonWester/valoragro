'use client';

import { useRef } from 'react';
import { Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { exportElementToPdf } from '@/lib/pdf';

interface FaturamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cfop: string;
}

const passos = (cfop: string) => [
  <>O vendedor emite a nota fiscal com CFOP <strong>{cfop}</strong>, seguindo o modelo de nota.</>,
  <>
    Envia por e-mail ao faturamento: nota fiscal eletrônica e XML, ticket de pesagem, ordem de carregamento e laudo de
    classificação, com a transportadora em cópia.
  </>,
  <>
    No assunto, usa o padrão <span className="rounded bg-neutral-100 px-1 font-mono text-xs">NF 0000 – VENDEDOR – PLACA ABC1D23</span>.
  </>,
  <>O faturamento emite a nota de entrada e responde no mesmo e-mail com DANFE e XML para a transportadora manifestar.</>,
  <>A transportadora manifesta a nota e envia o CT-e com o XML.</>,
];

/** Passo a passo da troca de notas entre vendedor, indústria e transportadora. */
export function FaturamentoDialog({ open, onOpenChange, cfop }: FaturamentoDialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Instrução de faturamento</DialogTitle>
          <DialogDescription>Envie ao vendedor junto com o modelo de nota.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
          <div ref={ref} className="bg-white p-6 text-sm leading-relaxed text-neutral-900">
            <h3 className="mb-4 font-display text-xl font-semibold">Como faturar a soja</h3>
            <ol className="list-decimal space-y-3 pl-5">
              {passos(cfop).map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
            <p className="mt-5 border-t pt-4 text-neutral-600">
              Troca de notas de segunda a sexta, das 7h30 às 17h. Para plantões de fim de semana, fale com o responsável pelo
              faturamento da sua unidade.
            </p>
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => ref.current && exportElementToPdf(ref.current, 'instrucao-faturamento.pdf')}>
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
