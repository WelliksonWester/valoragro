'use client';

import { useMemo } from 'react';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { parseSettings } from '@/lib/types';

/** Configurações do usuário, com os valores padrão quando ele ainda não salvou nenhuma. */
export function useUserSettings() {
  const firestore = useFirestore();
  const { user } = useUser();
  const ref = useMemoFirebase(
    () => (firestore && user ? doc(firestore, 'users', user.uid, 'settings', 'global') : null),
    [firestore, user],
  );
  const { data, isLoading } = useDoc(ref);
  const settings = useMemo(() => parseSettings(data), [data]);
  return { settings, ref, isLoading };
}
