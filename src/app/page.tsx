'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { Logo } from '@/components/valor-agro/logo';
import { PriceLadder } from '@/components/valor-agro/price-ladder';
import { SoyPricingEngine } from '@/lib/domain';
import { DEFAULT_SETTINGS, exemploCalculatorValues } from '@/lib/types';

const authSchema = z.object({
  email: z.string().email('Digite um e-mail válido.'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
});
type AuthValues = z.infer<typeof authSchema>;

function AuthForm({ mode, onSubmit, busy }: { mode: 'entrar' | 'criar'; onSubmit: (v: AuthValues) => void; busy: boolean }) {
  const form = useForm<AuthValues>({ resolver: zodResolver(authSchema), defaultValues: { email: '', password: '' } });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>E-mail</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" placeholder="voce@empresa.com.br" disabled={busy} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Senha</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'}
                  disabled={busy}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === 'entrar' ? (busy ? 'Entrando…' : 'Entrar') : busy ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </Form>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const [busy, setBusy] = useState(false);

  const exemplo = useMemo(() => new SoyPricingEngine(DEFAULT_SETTINGS).simular(exemploCalculatorValues()), []);

  useEffect(() => {
    if (!isUserLoading && user) router.replace('/dashboard');
  }, [user, isUserLoading, router]);

  const entrar = async ({ email, password }: AuthValues) => {
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setBusy(false);
      toast({ variant: 'destructive', title: 'E-mail ou senha incorretos', description: 'Confira os dados e tente de novo.' });
    }
  };

  const criar = async ({ email, password }: AuthValues) => {
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'users', cred.user.uid, 'settings', 'global'), DEFAULT_SETTINGS);
    } catch (error) {
      setBusy(false);
      const emUso = error instanceof Error && error.message.includes('email-already-in-use');
      toast({
        variant: 'destructive',
        title: emUso ? 'Este e-mail já tem conta' : 'Não foi possível criar a conta',
        description: emUso ? 'Use a aba Entrar.' : 'Tente de novo em instantes.',
      });
    }
  };

  return (
    <main className="min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 items-center gap-12 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <section>
          <div className="mb-10 flex items-center gap-2.5">
            <Logo className="h-9 w-9" />
            <span className="font-display text-xl font-semibold">ValorAgro</span>
          </div>

          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-[3.3rem]">
            Quanto a indústria pode pagar pela saca, do esmagamento até a nota.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Parte do preço do farelo e do óleo, desconta frete, custos e prazo, e aplica Funrural, ICMS e IBS/CBS
            vigentes na data da compra.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href="/demo">Testar agora, sem cadastro</Link>
            </Button>
            <span className="text-sm text-muted-foreground">Abre com um exemplo já preenchido.</span>
          </div>

          <div className="mt-10 max-w-xl rounded-lg border bg-card p-5">
            <PriceLadder resultado={exemplo} compact />
            <p className="mt-4 text-xs text-muted-foreground">
              Exemplo com farelo a R$ 1.800/t, óleo a R$ 6.200/t, frete CIF e pagamento em 30 dias, compra de produtor
              pessoa física dentro de MT.
            </p>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-6 shadow-[0_1px_0_hsl(var(--border)),0_12px_32px_-16px_hsl(var(--primary)/0.25)]">
          <h2 className="mb-4 text-lg font-semibold">Acessar sua conta</h2>
          <Tabs defaultValue="entrar">
            <TabsList className="mb-6 grid w-full grid-cols-2">
              <TabsTrigger value="entrar">Entrar</TabsTrigger>
              <TabsTrigger value="criar">Criar conta</TabsTrigger>
            </TabsList>
            <TabsContent value="entrar">
              <AuthForm mode="entrar" onSubmit={entrar} busy={busy || isUserLoading} />
            </TabsContent>
            <TabsContent value="criar">
              <AuthForm mode="criar" onSubmit={criar} busy={busy || isUserLoading} />
            </TabsContent>
          </Tabs>

          <p className="mt-5 border-t pt-4 text-center text-xs text-muted-foreground">
            Com conta, você salva o histórico e os parâmetros da sua indústria.
          </p>
        </section>
      </div>
    </main>
  );
}
