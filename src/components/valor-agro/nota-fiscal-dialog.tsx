'use client';

import { useRef } from 'react';
import { Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { SACA_KG, type ResultadoSimulacao } from '@/lib/domain';
import { exportElementToPdf } from '@/lib/pdf';
import type { CalculatorFormValues } from '@/lib/types';
import { cn, formatCurrency, formatDateBR, formatNumber, formatPercent } from '@/lib/utils';

interface NotaFiscalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  values: CalculatorFormValues;
  resultado: ResultadoSimulacao;
}

function Campo({ label, value, className, preencher }: { label: string; value?: string; className?: string; preencher?: boolean }) {
  return (
    <div className={cn('border border-neutral-800 px-2 py-1', className)}>
      <div className="text-[9px] font-semibold uppercase text-neutral-600">{label}</div>
      <div className={cn('min-h-[1.25rem] text-xs', preencher && 'text-red-700')}>{value ?? ''}</div>
    </div>
  );
}

/** Modelo de preenchimento da nota do vendedor, com os valores da simulação. Não é um DANFE. */
export function NotaFiscalDialog({ open, onOpenChange, values, resultado }: NotaFiscalDialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { codigos } = resultado;
  const quantidadeKg = resultado.pesoCargaTon * 1000;
  const precoKg = resultado.precoNotaSaca / SACA_KG;
  const valorTotal = resultado.valorNotaCarga;
  const icms = resultado.impostos.find((i) => i.id === 'icms');
  const ibsCbs = resultado.impostos.find((i) => i.id === 'ibs-cbs');
  const funrural = resultado.impostos.find((i) => i.id === 'funrural');
  const baseIcms = icms && icms.aliquota > 0 ? valorTotal : 0;
  const produtor = values.tipoVendedor !== 'Comerciante';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Modelo de nota fiscal</DialogTitle>
          <DialogDescription>
            Envie ao vendedor como referência de preenchimento. Os campos em vermelho ele completa com os dados dele.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[62vh]">
          <div ref={ref} className="space-y-3 bg-white p-5 text-neutral-900">
            <div className="grid grid-cols-6">
              <Campo label="Natureza da operação" value={codigos.naturezaOperacao} className="col-span-4" />
              <Campo label="CFOP" value={codigos.cfop} />
              <Campo label="Data de emissão" value={formatDateBR(values.dataOperacao)} />
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase">Emitente (vendedor)</p>
              <div className="grid grid-cols-6">
                <Campo label="Nome / razão social" value="Nome do vendedor" className="col-span-3" preencher />
                <Campo label={produtor ? 'CPF / CNPJ' : 'CNPJ'} value="000.000.000-00" className="col-span-2" preencher />
                <Campo label="UF" value={values.estadoOrigem} />
                <Campo label="Inscrição estadual" value="Inscrição do vendedor" className="col-span-3" preencher />
                <Campo
                  label="Contribuinte IBS/CBS"
                  value={values.contribuinteIbsCbs ? 'Sim' : 'Não (produtor não contribuinte)'}
                  className="col-span-3"
                />
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase">Destinatário (indústria)</p>
              <div className="grid grid-cols-6">
                <Campo label="Nome / razão social" value="Razão social da indústria" className="col-span-3" preencher />
                <Campo label="CNPJ" value="00.000.000/0000-00" className="col-span-2" preencher />
                <Campo label="UF" value={values.estadoDestino} />
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase">Produto</p>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-[9px] uppercase text-neutral-600">
                    {['Descrição', 'NCM', 'CST', 'Un.', 'Quantidade', 'Valor unitário', 'Valor total', 'Alíq. ICMS'].map((h) => (
                      <th key={h} className="border border-neutral-800 px-2 py-1 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="tabular">
                    <td className="border border-neutral-800 px-2 py-1">Soja em grãos</td>
                    <td className="border border-neutral-800 px-2 py-1">1201.90.00</td>
                    <td className="border border-neutral-800 px-2 py-1">{codigos.cst}</td>
                    <td className="border border-neutral-800 px-2 py-1">KG</td>
                    <td className="border border-neutral-800 px-2 py-1">{formatNumber(quantidadeKg, 0)}</td>
                    <td className="border border-neutral-800 px-2 py-1">{formatNumber(precoKg, 4)}</td>
                    <td className="border border-neutral-800 px-2 py-1">{formatNumber(valorTotal)}</td>
                    <td className="border border-neutral-800 px-2 py-1">{formatPercent(icms?.aliquota ?? 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase">Cálculo do imposto</p>
              <div className="grid grid-cols-4 tabular">
                <Campo label="Base de cálculo ICMS" value={formatCurrency(baseIcms)} />
                <Campo label="Valor do ICMS" value={formatCurrency((icms?.valorSaca ?? 0) / SACA_KG * quantidadeKg)} />
                <Campo label="Valor total dos produtos" value={formatCurrency(valorTotal)} />
                <Campo label="Valor total da nota" value={formatCurrency(valorTotal)} className="font-semibold" />
                <Campo label="CBS + IBS (alíquota)" value={formatPercent(ibsCbs?.aliquota ?? 0)} />
                <Campo
                  label="CBS + IBS (valor)"
                  value={formatCurrency((ibsCbs?.valorSaca ?? 0) / SACA_KG * quantidadeKg)}
                  className="col-span-3"
                />
              </div>
            </div>

            <div className="border border-neutral-800 p-2 text-[11px] leading-relaxed">
              <p className="mb-1 text-[9px] font-semibold uppercase text-neutral-600">Dados adicionais</p>
              {codigos.cst === '51' && <p>ICMS diferido conforme legislação da UF de origem.</p>}
              {produtor && funrural && funrural.aliquota > 0 && (
                <p>
                  Funrural/Senar de {formatPercent(funrural.aliquota)} retido pelo adquirente (
                  {formatCurrency(funrural.valorSaca / SACA_KG * quantidadeKg)}).
                </p>
              )}
              {ibsCbs?.observacao && <p>{ibsCbs.observacao}</p>}
              <p className="text-red-700">Informar a CND do emitente, o recolhimento do FETHAB (MT) e se a soja é Intacta.</p>
            </div>

            <p className="text-center text-[10px] font-semibold uppercase text-neutral-600">
              Modelo de preenchimento, sem valor fiscal
            </p>
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => ref.current && exportElementToPdf(ref.current, 'modelo-nota-fiscal.pdf', 'l')}
          >
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
