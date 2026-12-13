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

  const gap = compact ? 'space-y-1' : 'space-y-1.5';
  const py = compact ? 'py-1' : 'py-1.5';

  return (
    <figure className={cn('w-full', className)} aria-label="Composição do preço por saca">
      <ol className={gap}>
        <li className={py}>
          <div className="flex items-baseline justify-between gap-3 text-sm font-medium">
            <span>Valor do esmagamento</span>
            <span className="tabular">{formatCurrency(resultado.precoBrutoSaca)}</span>
          </div>
          <span className="relative mt-1.5 block h-2 rounded-sm bg-muted">
            <span className="absolute inset-y-0 left-0 w-full rounded-sm bg-primary" />
          </span>
        </li>

        {degraus.map((d) => (
          <li key={d.id} className={py}>
            <div className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
              <span className="truncate">{d.nome}</span>
              <span className="tabular">{formatCurrency(d.valorSaca)}</span>
            </div>
            <span className="relative mt-1.5 block h-2 rounded-sm bg-muted">
              <span className="absolute inset-y-0 left-0 rounded-l-sm bg-primary/30" style={{ width: pct(d.inicio) }} />
              <span
                className="absolute inset-y-0 rounded-sm bg-destructive"
                style={{ left: pct(d.inicio), width: `max(4px, ${pct(d.largura)})` }}
              />
            </span>
          </li>
        ))}

        <li className={cn('border-t', compact ? 'mt-1 pt-2' : 'mt-2 pt-3')}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold">Oferta ao produtor</span>
            <span
              className={cn(
                'tabular font-display font-semibold text-accent-foreground',
                compact ? 'text-xl' : 'text-3xl',
              )}
            >
              {formatCurrency(resultado.precoLiquidoSaca)}
            </span>
          </div>
          <span className="relative mt-2 block h-3 rounded-sm bg-muted">
            <span
              className="absolute inset-y-0 left-0 rounded-sm bg-vagem"
              style={{ width: pct(resultado.precoLiquidoSaca) }}
            />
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
