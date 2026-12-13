'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { setDoc } from 'firebase/firestore';
import { Save } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useUserSettings } from '@/hooks/use-user-settings';
import { DEFAULT_SETTINGS, userSettingsSchema, type UserSettings } from '@/lib/types';
import { FUNRURAL_VIGENCIAS, totalFunrural } from '@/lib/domain';
import { formatDateBR, formatPercent } from '@/lib/utils';

type Campo = { name: keyof UserSettings; label: string; unidade: string; descricao: string; step?: string };

const grupos: { titulo: string; dica: string; campos: Campo[] }[] = [
  {
    titulo: 'Indústria',
    dica: 'Rendimento do esmagamento e custo para processar a soja.',
    campos: [
      { name: 'rendimentoFarelo', label: 'Rendimento de farelo', unidade: 't/t', descricao: 'Quanto de farelo sai de 1 t de soja.', step: '0.001' },
      { name: 'rendimentoOleo', label: 'Rendimento de óleo', unidade: 't/t', descricao: 'Quanto de óleo sai de 1 t de soja.', step: '0.001' },
      { name: 'custoIndustria', label: 'Custo industrial', unidade: 'R$/t', descricao: 'Custo de processar 1 t de soja.' },
      { name: 'pesoCargaTon', label: 'Peso da carga', unidade: 't', descricao: 'Usado no total por carga e no modelo de nota.' },
    ],
  },
  {
    titulo: 'Comercial',
    dica: 'Descontos aplicados sobre o valor depois dos custos.',
    campos: [
      { name: 'taxaFinanceiraDiaria', label: 'Taxa financeira', unidade: '% ao dia', descricao: 'Custo de pagar a prazo.', step: '0.0001' },
      { name: 'margemPadrao', label: 'Margem', unidade: '%', descricao: 'Margem da indústria.' },
      { name: 'comissaoPadrao', label: 'Comissão', unidade: '%', descricao: 'Comissão do corretor.' },
    ],
  },
];

export default function SettingsPage() {
  const { toast } = useToast();
  const { settings, ref, isLoading } = useUserSettings();
  const [saving, setSaving] = useState(false);

  const form = useForm<UserSettings>({ resolver: zodResolver(userSettingsSchema), defaultValues: DEFAULT_SETTINGS });

  useEffect(() => {
    if (!isLoading) form.reset(settings);
  }, [isLoading, settings, form]);

  const onSubmit = form.handleSubmit(async (data) => {
    if (!ref) return;
    setSaving(true);
    try {
      await setDoc(ref, data, { merge: true });
      toast({ title: 'Configurações salvas', description: 'As próximas simulações já usam os novos valores.' });
    } catch {
      toast({ variant: 'destructive', title: 'Não foi possível salvar', description: 'Tente de novo em instantes.' });
    } finally {
      setSaving(false);
    }
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-muted-foreground">Parâmetros da sua indústria. Os impostos seguem a lei e não precisam ser digitados.</p>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-6 rounded-lg border bg-card p-6">
          {grupos.map((g) => (
            <section key={g.titulo} className="border-t pt-6 first:border-t-0 first:pt-0">
              <h2 className="text-lg font-semibold">{g.titulo}</h2>
              <p className="mb-4 text-sm text-muted-foreground">{g.dica}</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {g.campos.map((c) => (
                  <FormField
                    key={c.name}
                    control={form.control}
                    name={c.name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{c.label}</FormLabel>
                        <div className="relative">
                          <FormControl>
                            <Input
                              type="number"
                              step={c.step ?? '0.01'}
                              className="tabular pr-20"
                              name={field.name}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              value={Number.isNaN(field.value) ? '' : field.value}
                              onChange={(e) => field.onChange(e.target.value === '' ? 0 : e.target.valueAsNumber)}
                            />
                          </FormControl>
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                            {c.unidade}
                          </span>
                        </div>
                        <FormDescription>{c.descricao}</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </section>
          ))}
          <div className="flex justify-end border-t pt-5">
            <Button type="submit" disabled={saving || isLoading}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Salvando…' : 'Salvar configurações'}
            </Button>
          </div>
        </form>
      </Form>

      <section className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Funrural aplicado pelo sistema</h2>
        <p className="mb-4 text-sm text-muted-foreground">Escolhido pela data da operação. Valores sobre a venda, com RAT e Senar.</p>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="pb-2 font-medium">A partir de</th>
              <th className="pb-2 font-medium">Pessoa física</th>
              <th className="pb-2 font-medium">Pessoa jurídica</th>
              <th className="pb-2 font-medium">Base legal</th>
            </tr>
          </thead>
          <tbody className="tabular divide-y">
            {FUNRURAL_VIGENCIAS.map((v) => (
              <tr key={v.inicio}>
                <td className="py-2">{formatDateBR(v.inicio)}</td>
                <td className="py-2">{formatPercent(totalFunrural(v.pf))}</td>
                <td className="py-2">{formatPercent(totalFunrural(v.pj))}</td>
                <td className="py-2 text-muted-foreground">{v.fonte}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
