'use client';

import { doc, setDoc } from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Calculator } from '@/components/valor-agro/calculator';
import { useUserSettings } from '@/hooks/use-user-settings';
import type { SavedCalculation } from '@/lib/types';

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { settings, isLoading } = useUserSettings();

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando configurações…</p>;

  return (
    <Calculator
      settings={settings}
      onSave={async (data, resultado) => {
        if (!firestore || !user) throw new Error('Sem sessão');
        const id = crypto.randomUUID();
        const registro: SavedCalculation = {
          id,
          versao: 2,
          identificacao: data.identificacao,
          data,
          results: resultado,
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(firestore, 'users', user.uid, 'soyCalculations', id), registro);
      }}
    />
  );
}
