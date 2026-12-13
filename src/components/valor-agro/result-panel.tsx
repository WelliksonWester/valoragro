'use client';

import type { ResultadoSimulacao } from '@/lib/domain';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';
import { PriceLadder } from './price-ladder';

export function ResultPanel({ resultado }: { resultado: ResultadoSimulacao }) {
  const { codigos } = resultado;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Quanto oferecer por saca</h2>
        <p className="text-sm text-muted-foreground">Atualiza enquanto você preenche.</p>
      </div>

      <PriceLadder resultado={resultado} />

      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border text-sm">
        {[
          ['Valor da nota', formatCurrency(resultado.precoNotaSaca), 'por saca'],
          ['Líquido', formatCurrency(resultado.precoLiquidoTon), 'por tonelada'],
          ['Carga', formatCurrency(resultado.precoLiquidoCarga), `${formatNumber(resultado.pesoCargaTon, 0)} t líquidas`],
        ].map(([t, v, s]) => (
          <div key={t} className="bg-card p-3">
            <dt className="text-xs text-muted-foreground">{t}</dt>
            <dd className="tabular mt-0.5 font-semibold">{v}</dd>
            <dd className="text-xs text-muted-foreground">{s}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-semibold">Impostos da venda</h3>
        <ul className="divide-y rounded-md border text-sm">
          {resultado.impostos.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-4 p-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {i.nome} <span className="tabular font-normal text-muted-foreground">{formatPercent(i.aliquota)}</span>
                </p>
                {i.observacao && <p className="text-xs text-muted-foreground">{i.observacao}</p>}
              </div>
              <p className="tabular shrink-0 text-right">
                {formatCurrency(i.valorSaca)}
                {!i.deduzDoPreco && i.valorSaca > 0 && (
                  <span className="block text-xs text-muted-foreground">só destaque</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-md bg-secondary px-3 py-2.5 text-sm">
        <span>
          CFOP <strong className="tabular">{codigos.cfop}</strong>
        </span>
        <span>
          CST <strong className="tabular">{codigos.cst}</strong>{' '}
          <span className="text-muted-foreground">{codigos.descricaoCst.toLowerCase()}</span>
        </span>
        <span className="w-full text-xs text-muted-foreground">{codigos.naturezaOperacao}</span>
      </div>
    </div>
  );
}
