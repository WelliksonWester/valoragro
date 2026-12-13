'use client';

import { useState } from 'react';
import Link from 'next/link';
import { collection, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Eye, Trash2 } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { HistoryDetailDialog } from '@/components/valor-agro/history-detail-dialog';
import { precoLiquidoSalvo, type SavedCalculation } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

export default function HistoryPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [selecionada, setSelecionada] = useState<SavedCalculation | null>(null);

  const q = useMemoFirebase(
    () =>
      firestore && user
        ? query(collection(firestore, 'users', user.uid, 'soyCalculations'), orderBy('createdAt', 'desc'))
        : null,
    [firestore, user],
  );
  const { data: calculos, isLoading } = useCollection<SavedCalculation>(q);

  const excluir = async (c: SavedCalculation) => {
    if (!firestore || !user) return;
    try {
      await deleteDoc(doc(firestore, 'users', user.uid, 'soyCalculations', c.id));
      toast({ title: 'Simulação excluída', description: `"${c.identificacao}" saiu do histórico.` });
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível excluir', description: 'Tente de novo em instantes.' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Histórico</h1>
        <p className="text-sm text-muted-foreground">Simulações que você salvou, da mais recente para a mais antiga.</p>
      </div>

      <div className="rounded-lg border bg-card">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Carregando histórico…</p>
        ) : !calculos?.length ? (
          <div className="p-10 text-center">
            <p className="font-medium">Nenhuma simulação salva</p>
            <p className="mt-1 text-sm text-muted-foreground">Faça um cálculo e use “Salvar no histórico” para ele aparecer aqui.</p>
            <Button asChild className="mt-4">
              <Link href="/dashboard">Abrir a calculadora</Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Carga</TableHead>
                <TableHead className="text-right">Esmagamento por saca</TableHead>
                <TableHead className="text-right">Oferta por saca</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {calculos.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="tabular whitespace-nowrap text-muted-foreground">
                    {format(new Date(c.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                  </TableCell>
                  <TableCell className="font-medium">{c.identificacao}</TableCell>
                  <TableCell className="tabular text-right">{formatCurrency(c.results.precoBrutoSaca)}</TableCell>
                  <TableCell className="tabular text-right font-semibold text-accent-foreground">
                    {formatCurrency(precoLiquidoSalvo(c))}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Ver ${c.identificacao}`} onClick={() => setSelecionada(c)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Excluir ${c.identificacao}`}
                        className="text-destructive hover:text-destructive"
                        onClick={() => excluir(c)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <HistoryDetailDialog calculation={selecionada} onOpenChange={(o) => !o && setSelecionada(null)} />
    </div>
  );
}
