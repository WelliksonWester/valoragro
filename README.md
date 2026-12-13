# ValorAgro

[![CI](https://github.com/WelliksonWester/valoragro/actions/workflows/ci.yml/badge.svg)](https://github.com/WelliksonWester/valoragro/actions/workflows/ci.yml)

Calculadora de preço da soja para indústrias esmagadoras. Parte do valor do farelo e do óleo (a paridade de esmagamento), desconta frete, custos e prazo, e aplica Funrural, ICMS e IBS/CBS vigentes na data da venda. O resultado é quanto a indústria pode pagar por saca e quanto sobra para o vendedor.

**Teste sem cadastro: [valoragro.viwell.com.br/demo](https://valoragro.viwell.com.br/demo)**

![Calculadora do ValorAgro](docs/screenshots/calculadora.png)

## O que ele faz

- **Preço por saca em tempo real.** A escada de preço mostra cada desconto, do valor do esmagamento até o oferta ao produtor, e recalcula enquanto você digita.
- **Impostos pela data da operação.** As alíquotas ficam em tabelas com data de vigência. Simular uma venda de 2025, de 2026 ou de 2027 usa a regra certa de cada época.
- **Reforma tributária.** Calcula o destaque de IBS/CBS de 2026, com a redução de 60% para produto in natura, e trata o produtor não contribuinte (receita abaixo de R$ 3,6 milhões).
- **CFOP e CST automáticos.** Venda interna sai com ICMS diferido (CST 51); para outra UF sai tributada (CST 00) a 7% ou 12%.
- **Modelo de nota e instrução de faturamento** em PDF, para enviar ao vendedor.
- **Histórico e configurações por usuário** no Firebase, e um **modo demonstração** (`/demo`) que funciona sem conta.

## Regras fiscais

| Tributo | Como o sistema calcula |
| --- | --- |
| Funrural, produtor PF | 1,50% até 31/03/2026, 1,63% desde 01/04/2026 e 1,76% a partir de 01/03/2027 |
| Funrural, produtor PJ | 2,05%, 2,23% e 2,41% nas mesmas datas |
| Funrural pela folha | PF paga só o Senar (0,20%) sobre a venda; PJ não paga sobre a venda |
| ICMS | 7% do Sul/Sudeste (exceto ES) para N, NE, CO e ES; 12% nos demais casos; 0% na venda interna (diferido) |
| IBS/CBS | 0,9% + 0,1% em 2026 com redução de 60%, só destacados na nota (não reduzem o preço) |

Detalhes e fontes em [`docs/business/projeto-valor-agro.md`](docs/business/projeto-valor-agro.md). O sistema é uma ferramenta de simulação e não substitui a análise de um contador.

## Arquitetura

```
src/
├── lib/domain/        Regras de negócio em TypeScript puro, sem React nem Firebase
│   ├── engine.ts      SoyPricingEngine: esmagamento, custos e montagem da escada de preço
│   ├── tax-rules.ts   Uma classe por imposto (padrão Strategy)
│   ├── tax-tables.ts  Alíquotas com data de vigência
│   ├── fiscal-codes.ts  CFOP e CST
│   └── engine.test.ts 35 testes com Vitest
├── components/valor-agro/  Interface: formulário, escada de preço, nota fiscal
├── app/               Rotas do Next.js (início, demonstração, painel)
└── firebase/          Autenticação e Firestore
```

- **Domínio isolado.** Todo o cálculo está em `src/lib/domain` e é testado sem navegador. A interface só chama `engine.simular()`.
- **Strategy para impostos.** Cada tributo implementa `RegraImposto`. Incluir um imposto novo é criar uma classe e registrá-la, sem mexer no motor.
- **Leis viram dados.** Uma mudança de alíquota é uma linha nova na tabela de vigências, com a base legal ao lado.
- **CI** no GitHub Actions: checagem de tipos, testes e build a cada push.

Diagramas em PlantUML em [`docs/diagrams`](docs/diagrams).

## Tecnologias

Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod 4, Firebase Auth e Firestore, Vitest.

## Como rodar

Precisa de Node.js 22 ou mais novo.

```bash
git clone https://github.com/WelliksonWester/valoragro.git
cd valoragro
npm install
npm run dev      # http://localhost:9002
npm test         # testes do motor de cálculo
npm run build    # build de produção
```

Para testar sem criar conta, abra `http://localhost:9002/demo`. Para usar outro projeto do Firebase, defina as variáveis `NEXT_PUBLIC_FIREBASE_*` (veja `src/firebase/config.ts`).

## Histórico

Este repositório é a versão 2 do [soy-pricing-engine](https://github.com/WelliksonWester/soy-pricing-engine), meu projeto da faculdade. Na reescrita:

- o cálculo saiu dos componentes e ganhou testes;
- as alíquotas passaram a ter data de vigência, com Funrural de produtor PJ e as mudanças de 2026 e 2027;
- entrou o IBS/CBS da reforma tributária;
- o CST foi corrigido (diferido na venda interna, tributado na interestadual) e a regra de 7% passou a incluir o Espírito Santo como destino;
- o peso da carga ficou configurável e igual no resultado e na nota (antes eram 30 t num lugar e 40 t no outro);
- salvar agora espera a gravação terminar antes de confirmar;
- as dependências foram atualizadas e o `npm audit` não aponta vulnerabilidades;
- a interface foi redesenhada e ganhou o modo demonstração.

| Antes | Depois |
| --- | --- |
| ![v1](docs/screenshots/v1-calculadora.png) | ![v2](docs/screenshots/calculadora.png) |
