'use client';

import type { ResultadoSimulacao } from '@/lib/domain';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';
import { PriceLadder } from './price-ladder';

export function ResultPanel({ resultado }: { resultado: ResultadoSimulacao }) {
  const { codigos } = resultado;
  const incidem = resultado.impostos.filter((i) => i.aliquota > 0);
  const naoIncidem = resultado.impostos.filter((i) => i.aliquota === 0);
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
          ['Oferta', formatCurrency(resultado.precoLiquidoTon), 'por tonelada'],
          ['Oferta pela carga', formatCurrency(resultado.precoLiquidoCarga), `${formatNumber(resultado.pesoCargaTon, 0)} t`],
        ].map(([t, v, s]) => (
          <div key={t} className="bg-card p-3">
            <dt className="text-xs text-muted-foreground">{t}</dt>
            <dd className="tabular mt-0.5 font-semibold">{v}</dd>
            <dd className="text-xs text-muted-foreground">{s}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-semibold">Impostos da compra</h3>
        {incidem.length > 0 && (
          <ul className="divide-y rounded-md border text-sm">
            {incidem.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-4 p-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {i.nome}{' '}
                    <span className="tabular font-normal text-muted-foreground">{formatPercent(i.aliquota)}</span>
                  </p>
                  {i.observacao && <p className="text-xs text-muted-foreground">{i.observacao}</p>}
                </div>
                <p className="tabular shrink-0 text-right">
                  {formatCurrency(i.valorSaca)}
                  {!i.deduzDoPreco && <span className="block text-xs text-muted-foreground">só destaque</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
        {naoIncidem.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Não incidem nesta compra:{' '}
            {naoIncidem.map((i) => `${i.nome} (${i.motivoNaoIncide ?? 'não se aplica'})`).join('; ')}.
          </p>
        )}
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
