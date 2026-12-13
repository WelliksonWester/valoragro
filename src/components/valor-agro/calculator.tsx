'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, ReceiptText, RotateCcw, Save } from 'lucide-react';
import { Form } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { SoyPricingEngine, type ResultadoSimulacao } from '@/lib/domain';
import {
  calculatorSchema,
  defaultCalculatorValues,
  type CalculatorFormValues,
  type UserSettings,
} from '@/lib/types';
import { PriceForm } from './price-form';
import { ResultPanel } from './result-panel';
import { FaturamentoDialog } from './faturamento-dialog';
import { NotaFiscalDialog } from './nota-fiscal-dialog';

const calculoSchema = calculatorSchema.omit({ identificacao: true });

interface CalculatorProps {
  settings: UserSettings;
  initialValues?: CalculatorFormValues;
  /** Sem onSave a calculadora funciona normalmente, só não guarda o histórico (modo demonstração). */
  onSave?: (values: CalculatorFormValues, resultado: ResultadoSimulacao) => Promise<void>;
}

export function Calculator({ settings, initialValues, onSave }: CalculatorProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<'nota' | 'faturamento' | null>(null);
  const resultadoRef = useRef<HTMLElement>(null);
  const [resultadoVisivel, setResultadoVisivel] = useState(true);

  // No celular, a barra fixa com a oferta só aparece quando o painel de resultado sai da tela.
  useEffect(() => {
    const el = resultadoRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([e]) => setResultadoVisivel(e.isIntersecting), { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const form = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorSchema),
    defaultValues: initialValues ?? defaultCalculatorValues(),
    mode: 'onChange',
  });

  const values = useWatch({ control: form.control });
  const engine = useMemo(() => new SoyPricingEngine(settings), [settings]);

  const resultado = useMemo(() => {
    const parsed = calculoSchema.safeParse(values);
    return parsed.success ? engine.simular(parsed.data) : null;
  }, [values, engine]);

  const temValores = !!resultado && resultado.precoBrutoSaca > 0;

  const handleSave = form.handleSubmit(async (data) => {
    if (!onSave || !resultado) return;
    setSaving(true);
    try {
      await onSave(data, resultado);
      toast({ title: 'Simulação salva', description: `"${data.identificacao}" está no histórico.` });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Não foi possível salvar',
        description: 'Verifique a conexão e tente salvar de novo.',
      });
    } finally {
      setSaving(false);
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={handleSave} className="grid grid-cols-1 gap-8 pb-16 xl:pb-0 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="order-2 self-start rounded-lg border bg-card p-5 sm:p-6 xl:order-none">
          <PriceForm form={form} />
        </div>

        <aside ref={resultadoRef} id="resultado" className="order-1 scroll-mt-4 xl:order-none xl:sticky xl:top-6 xl:self-start">
          <div className="rounded-lg border bg-card p-5 sm:p-6">
            {temValores && resultado ? (
              <ResultPanel resultado={resultado} />
            ) : (
              <div className="py-10 text-center">
                <h2 className="text-lg font-semibold">Quanto oferecer por saca</h2>
                <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
                  {values.precoFarelo && !resultado
                    ? 'Confira a data em Dados fiscais: ela precisa estar no formato dd/mm/aaaa.'
                    : 'Preencha os preços do farelo e do óleo para ver quanto dá para oferecer.'}
                </p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-2 border-t pt-5">
              {onSave ? (
                <Button type="submit" className="col-span-2" disabled={!temValores || saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Salvando…' : 'Salvar no histórico'}
                </Button>
              ) : (
                <p className="col-span-2 rounded-md bg-accent px-3 py-2 text-xs text-accent-foreground">
                  Modo demonstração: os cálculos funcionam, mas nada é salvo. Entre com uma conta para guardar o histórico.
                </p>
              )}
              <Button type="button" variant="outline" disabled={!temValores} onClick={() => setDialog('nota')}>
                <ReceiptText className="mr-2 h-4 w-4" />
                Modelo de NF
              </Button>
              <Button type="button" variant="outline" disabled={!temValores} onClick={() => setDialog('faturamento')}>
                <FileText className="mr-2 h-4 w-4" />
                Instrução
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="col-span-2 text-muted-foreground"
                onClick={() => form.reset(defaultCalculatorValues())}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Limpar campos
              </Button>
            </div>
          </div>
        </aside>
      </form>

      {temValores && resultado && !resultadoVisivel && (
        <a
          href="#resultado"
          className="fixed inset-x-3 bottom-3 z-20 flex items-center justify-between rounded-md bg-primary px-4 py-3 text-primary-foreground shadow-lg xl:hidden"
        >
          <span className="text-sm">Oferta por saca</span>
          <span className="tabular font-display text-lg font-semibold text-accent">
            {formatCurrency(resultado.precoLiquidoSaca)}
          </span>
        </a>
      )}

      {resultado && (
        <>
          <NotaFiscalDialog
            open={dialog === 'nota'}
            onOpenChange={(o) => setDialog(o ? 'nota' : null)}
            values={form.getValues()}
            resultado={resultado}
          />
          <FaturamentoDialog
            open={dialog === 'faturamento'}
            onOpenChange={(o) => setDialog(o ? 'faturamento' : null)}
            cfop={resultado.codigos.cfop}
            identificacao={form.getValues('identificacao')}
          />
        </>
      )}
    </Form>
  );
}
