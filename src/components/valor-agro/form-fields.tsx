'use client';

import type { Control, FieldPath } from 'react-hook-form';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { CalculatorFormValues } from '@/lib/types';

type Name = FieldPath<CalculatorFormValues>;

interface NumberFieldProps {
  control: Control<CalculatorFormValues>;
  name: Name;
  label: string;
  unidade?: string;
  descricao?: string;
  disabled?: boolean;
  step?: string;
}

/** Campo numérico com a unidade escrita dentro do campo (R$/t, %, dias). */
export function NumberField({ control, name, label, unidade, descricao, disabled, step = '0.01' }: NumberFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                type="number"
                inputMode="decimal"
                step={step}
                min={0}
                disabled={disabled}
                className={cn('tabular', unidade && 'pr-14')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={Number.isNaN(field.value) ? '' : (field.value as number)}
                onChange={(e) => field.onChange(e.target.value === '' ? 0 : e.target.valueAsNumber)}
              />
            </FormControl>
            {unidade && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                {unidade}
              </span>
            )}
          </div>
          {descricao && <FormDescription>{descricao}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface SelectFieldProps {
  control: Control<CalculatorFormValues>;
  name: Name;
  label: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
}

export function SelectField({ control, name, label, options, disabled }: SelectFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select onValueChange={field.onChange} value={String(field.value)} disabled={disabled}>
            <FormControl>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Bloco do formulário com título e uma frase do que ele cobre. */
export function FormSection({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="border-t pt-6 first:border-t-0 first:pt-0">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}
