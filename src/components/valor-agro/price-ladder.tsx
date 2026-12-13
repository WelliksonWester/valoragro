'use client';

import type { ResultadoSimulacao } from '@/lib/domain';
import { cn, formatCurrency } from '@/lib/utils';

interface PriceLadderProps {
  resultado: ResultadoSimulacao;
  className?: string;
  /** Versão menor, usada na tela inicial e no histórico. */
  compact?: boolean;
}

/**
 * Escada de preço: parte do valor do esmagamento e desce, desconto por desconto,
 * até o que sobra para o vendedor. A largura de cada barra é proporcional ao valor.
 */
export function PriceLadder({ resultado, className, compact = false }: PriceLadderProps) {
  const topo = Math.max(resultado.precoBrutoSaca, 0.01);
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / topo) * 100))}%`;

  let corrente = resultado.precoBrutoSaca;
  const degraus = resultado.degraus
    .filter((d) => d.valorSaca !== 0)
    .map((d) => {
      const fim = corrente + d.valorSaca;
      const linha = { ...d, inicio: fim, largura: -d.valorSaca };
      corrente = fim;
      return linha;
    });

  const rowGap = compact ? 'py-1' : 'py-1.5';

  return (
    <figure className={cn('w-full', className)} aria-label="Composição do preço por saca">
      <ol className="space-y-0">
        <li className={cn('grid grid-cols-[minmax(0,10.5rem)_1fr_auto] items-center gap-3', rowGap)}>
          <span className="text-sm font-medium">Valor do esmagamento</span>
          <span className="relative h-3 rounded-sm bg-muted">
            <span className="absolute inset-y-0 left-0 w-full rounded-sm bg-primary" />
          </span>
          <span className="tabular text-sm font-medium">{formatCurrency(resultado.precoBrutoSaca)}</span>
        </li>

        {degraus.map((d) => (
          <li key={d.id} className={cn('grid grid-cols-[minmax(0,10.5rem)_1fr_auto] items-center gap-3', rowGap)}>
            <span className="truncate text-sm text-muted-foreground">{d.nome}</span>
            <span className="relative h-3 rounded-sm bg-muted">
              <span
                className="absolute inset-y-0 rounded-sm bg-destructive/70"
                style={{ left: pct(d.inicio), width: pct(d.largura) }}
              />
              <span className="absolute inset-y-0 left-0 rounded-l-sm bg-primary/15" style={{ width: pct(d.inicio) }} />
            </span>
            <span className="tabular text-sm text-muted-foreground">{formatCurrency(d.valorSaca)}</span>
          </li>
        ))}

        <li
          className={cn(
            'mt-2 grid grid-cols-[minmax(0,10.5rem)_1fr_auto] items-center gap-3 border-t pt-3',
            compact && 'mt-1 pt-2',
          )}
        >
          <span className="text-sm font-semibold">Oferta ao produtor</span>
          <span className="relative h-4 rounded-sm bg-muted">
            <span
              className="absolute inset-y-0 left-0 rounded-sm bg-vagem"
              style={{ width: pct(resultado.precoLiquidoSaca) }}
            />
          </span>
          <span
            className={cn(
              'tabular font-display font-semibold text-accent-foreground',
              compact ? 'text-lg' : 'text-2xl',
            )}
          >
            {formatCurrency(resultado.precoLiquidoSaca)}
          </span>
        </li>
      </ol>
      <figcaption className="sr-only">
        Valor do esmagamento {formatCurrency(resultado.precoBrutoSaca)}, oferta ao produtor{' '}
        {formatCurrency(resultado.precoLiquidoSaca)} por saca.
      </figcaption>
    </figure>
  );
}
