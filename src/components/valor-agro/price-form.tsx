'use client';

import { useEffect } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { ChevronDown } from 'lucide-react';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { UFS } from '@/lib/states';
import type { CalculatorFormValues } from '@/lib/types';
import { formatDateBR } from '@/lib/utils';
import { DateField, FormSection, NumberField, SelectField } from './form-fields';

const ufOptions = UFS.map((uf) => ({ value: uf, label: uf }));

const VENDEDOR: Record<CalculatorFormValues['tipoVendedor'], string> = {
  'Produtor Rural PF': 'Produtor PF',
  'Produtor Rural PJ': 'Produtor PJ',
  Comerciante: 'Comerciante',
};

export function PriceForm({ form }: { form: UseFormReturn<CalculatorFormValues> }) {
  const { control, setValue } = form;
  const [tipoOperacao, tipoVendedor, estadoOrigem, tipoFrete, dataOperacao, opcaoFunrural, contribuinte] = useWatch({
    control,
    name: ['tipoOperacao', 'tipoVendedor', 'estadoOrigem', 'tipoFrete', 'dataOperacao', 'opcaoFunrural', 'contribuinteIbsCbs'],
  });

  const interestadual = tipoOperacao === 'Interestadual';
  const comerciante = tipoVendedor === 'Comerciante';

  // Na operação interna, destino = origem.
  useEffect(() => {
    if (!interestadual) setValue('estadoDestino', estadoOrigem);
  }, [interestadual, estadoOrigem, setValue]);

  // Comerciante é sempre contribuinte de IBS/CBS.
  useEffect(() => {
    if (comerciante) setValue('contribuinteIbsCbs', true);
  }, [comerciante, setValue]);

  const resumoFiscal = [
    VENDEDOR[tipoVendedor],
    comerciante ? null : opcaoFunrural === 'Faturamento' ? 'Funrural sobre a venda' : 'Funrural sobre a folha',
    contribuinte ? 'contribuinte de IBS/CBS' : 'não contribuinte de IBS/CBS',
    dataOperacao ? formatDateBR(dataOperacao) : 'sem data',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-8">
      <FormField
        control={control}
        name="identificacao"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Nome da carga</FormLabel>
            <FormControl>
              <Input placeholder="Ex.: Fazenda Boa Vista, contrato 118" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormSection title="Mercado" hint="Preços de venda do farelo e do óleo, que definem quanto vale a soja esmagada.">
        <NumberField control={control} name="precoFarelo" label="Preço do farelo" unidade="R$/t" />
        <NumberField control={control} name="freteFarelo" label="Frete do farelo" unidade="R$/t" />
        <NumberField control={control} name="precoOleo" label="Preço do óleo" unidade="R$/t" />
        <NumberField control={control} name="freteOleo" label="Frete do óleo" unidade="R$/t" />
        <NumberField
          control={control}
          name="icmsOleo"
          label="ICMS na venda do óleo"
          unidade="%"
          descricao="Custo da indústria, descontado do valor da soja."
        />
      </FormSection>

      <FormSection title="Origem, frete e prazo" hint="De onde vem a soja, para onde vai e quando você paga.">
        <SelectField
          control={control}
          name="tipoOperacao"
          label="Destino"
          options={[
            { value: 'Intraestadual', label: 'Dentro do estado' },
            { value: 'Interestadual', label: 'Para outro estado' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectField control={control} name="estadoOrigem" label="UF de origem" options={ufOptions} />
          <SelectField
            control={control}
            name="estadoDestino"
            label="UF de destino"
            options={ufOptions}
            disabled={!interestadual}
          />
        </div>
        <FormField
          control={control}
          name="tipoFrete"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Frete da soja</FormLabel>
              <FormControl>
                <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-2 gap-2">
                  {[
                    { v: 'CIF', l: 'CIF', d: 'Você paga o frete' },
                    { v: 'FOB', l: 'FOB', d: 'Produtor entrega' },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className="flex cursor-pointer items-center gap-2 rounded-md border p-2.5 text-sm has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary"
                    >
                      <RadioGroupItem value={o.v} />
                      <span>
                        <span className="font-medium">{o.l}</span>
                        <span className="block text-xs text-muted-foreground">{o.d}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              </FormControl>
            </FormItem>
          )}
        />
        <NumberField
          control={control}
          name="freteSoja"
          label="Valor do frete"
          unidade="R$/t"
          disabled={tipoFrete !== 'CIF'}
        />
        <NumberField control={control} name="diasFinanceiro" label="Prazo de pagamento" unidade="dias" step="1" />
        <NumberField control={control} name="outrosCustos" label="Classificação e outros" unidade="R$/t" />
      </FormSection>

      <details className="group border-t pt-6">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-sm [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-display text-lg font-semibold">Dados fiscais</span>
            <span className="block text-sm text-muted-foreground">{resumoFiscal}</span>
          </span>
          <span className="mt-1 flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
            <span className="group-open:hidden">Alterar</span>
            <span className="hidden group-open:inline">Fechar</span>
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateField control={control} name="dataOperacao" label="Data da operação" />
          <SelectField
            control={control}
            name="tipoVendedor"
            label="Vendedor"
            options={[
              { value: 'Produtor Rural PF', label: 'Produtor rural pessoa física' },
              { value: 'Produtor Rural PJ', label: 'Produtor rural pessoa jurídica' },
              { value: 'Comerciante', label: 'Comerciante (revenda)' },
            ]}
          />
          <SelectField
            control={control}
            name="opcaoFunrural"
            label="Funrural recolhido sobre"
            disabled={comerciante}
            options={[
              { value: 'Faturamento', label: 'A venda (comercialização)' },
              { value: 'Folha', label: 'A folha de pagamento' },
            ]}
          />
          <FormField
            control={control}
            name="contribuinteIbsCbs"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start justify-between gap-4 rounded-md border p-3">
                <div className="space-y-1">
                  <FormLabel>Contribuinte de IBS/CBS</FormLabel>
                  <FormDescription>Produtor com receita abaixo de R$ 3,6 milhões por ano pode não ser.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} disabled={comerciante} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
      </details>
    </div>
  );
}
