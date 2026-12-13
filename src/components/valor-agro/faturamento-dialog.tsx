'use client';

import { Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { DOCUMENTOS_FATURAMENTO, PASSOS_FATURAMENTO, baixarInstrucao } from '@/lib/documents/instrucao-faturamento';

interface FaturamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cfop: string;
  identificacao: string;
}

/** Passo a passo da troca de notas entre vendedor, indústria e transportadora. */
export function FaturamentoDialog({ open, onOpenChange, cfop, identificacao }: FaturamentoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Instrução de faturamento</DialogTitle>
          <DialogDescription>Envie ao vendedor junto com o modelo de nota.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[62vh]">
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <ol className="space-y-4">
              {PASSOS_FATURAMENTO(cfop).map((p, i) => (
                <li key={p.titulo} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium">{p.titulo}</p>
                    <p className={i === 2 ? 'font-mono text-sm text-muted-foreground' : 'text-sm text-muted-foreground'}>
                      {p.texto}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="self-start rounded-md bg-accent p-4">
              <p className="mb-2 text-sm font-semibold text-accent-foreground">Documentos do e-mail</p>
              <ul className="space-y-1.5 text-sm">
                {DOCUMENTOS_FATURAMENTO.map((d) => (
                  <li key={d} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm border border-primary" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">
            Troca de notas de segunda a sexta, das 7h30 às 17h. Para plantões de fim de semana, fale com o responsável pelo
            faturamento da sua unidade.
          </p>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => baixarInstrucao(cfop, identificacao)}>
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
