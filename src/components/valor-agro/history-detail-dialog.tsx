'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { isResultadoV2, type SavedCalculation } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { ResultPanel } from './result-panel';

interface HistoryDetailDialogProps {
  calculation: SavedCalculation | null;
  onOpenChange: (open: boolean) => void;
}

export function HistoryDetailDialog({ calculation, onOpenChange }: HistoryDetailDialogProps) {
  return (
    <Dialog open={!!calculation} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {calculation && (
          <>
            <DialogHeader>
              <DialogTitle>{calculation.identificacao}</DialogTitle>
              <DialogDescription>
                Salva em {format(new Date(calculation.createdAt), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: ptBR })}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh] pr-3">
              {isResultadoV2(calculation.results) ? (
                <ResultPanel resultado={calculation.results} />
              ) : (
                <div className="space-y-2 text-sm">
                  <p className="text-muted-foreground">Simulação feita na versão anterior, sem a composição detalhada.</p>
                  <p>Valor do esmagamento por saca: {formatCurrency(calculation.results.precoBrutoSaca)}</p>
                  <p>Impostos por saca: {formatCurrency(calculation.results.impostosSaca)}</p>
                  <p className="font-semibold">Líquido por saca: {formatCurrency(calculation.results.precoLiquidoFinalSaca)}</p>
                </div>
              )}
            </ScrollArea>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
