'use client';

import { AppShell } from '@/components/valor-agro/app-shell';
import { Calculator } from '@/components/valor-agro/calculator';
import { DEFAULT_SETTINGS, exemploCalculatorValues } from '@/lib/types';

/** Calculadora aberta, sem login, com uma operação de exemplo já preenchida. */
export default function DemoPage() {
  return (
    <AppShell>
      <Calculator settings={DEFAULT_SETTINGS} initialValues={exemploCalculatorValues()} />
    </AppShell>
  );
}
