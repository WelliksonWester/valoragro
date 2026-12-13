<div align="center">

# ValorAgro

**Quanto oferecer ao produtor pela saca de soja, do esmagamento até a nota.**

[![CI](https://github.com/WelliksonWester/valoragro/actions/workflows/ci.yml/badge.svg)](https://github.com/WelliksonWester/valoragro/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/testes-35-6E9F18?logo=vitest&logoColor=white)

[**Abrir a demonstração**](https://valoragro.viwell.com.br/demo) · sem cadastro, com um exemplo já preenchido

![Calculadora do ValorAgro](docs/screenshots/calculadora.png)

</div>

## O problema

Quem compra soja para esmagar calcula a oferta de trás para frente: parte do que o farelo e o óleo valem, tira frete, custo industrial, prazo e impostos, e chega ao preço por saca. Essa conta costuma viver em planilhas com alíquotas fixas nas células.

Só que os impostos mudam com a data. O Funrural do produtor pessoa física foi de 1,50% para 1,63% em abril de 2026 e vai para 1,76% em março de 2027, e a reforma tributária colocou IBS e CBS na nota a partir de 2026. A mesma compra pode ter carga diferente conforme o dia em que fecha.

O ValorAgro faz essa conta com as regras vigentes na data da operação e mostra cada desconto que leva do valor do esmagamento à oferta ao produtor.

## Funcionalidades

- **Escada de preço:** cada desconto, do valor do esmagamento à oferta, recalculado enquanto você digita.
- **Alíquotas por vigência:** Funrural (PF e PJ, sobre a venda ou sobre a folha), ICMS interestadual e IBS/CBS escolhidos pela data da compra.
- **Reforma tributária:** destaque de IBS/CBS de 2026 com redução de 60% para produto in natura e o caso do produtor não contribuinte.
- **CFOP e CST** definidos pela operação e pelo tipo de vendedor.
- **Documentos para o produtor:** modelo de nota fiscal e instrução de faturamento em PDF.
- **Histórico e parâmetros por usuário** no Firestore, e um **modo demonstração** que roda sem conta.

## Arquitetura

```mermaid
flowchart LR
    UI["Formulário (React Hook Form + Zod)"] -->|dados válidos| E[SoyPricingEngine]
    E --> R1[FunruralRule]
    E --> R2[IcmsInterestadualRule]
    E --> R3[IbsCbsRule]
    R1 & R3 -.-> T[(Tabelas de vigência)]
    E --> F[CFOP e CST]
    E -->|ResultadoSimulacao| L[Escada de preço]
    E -->|ResultadoSimulacao| P[PDFs]
    L -->|salvar| DB[(Firestore)]
```

O cálculo inteiro está em [`src/lib/domain`](src/lib/domain), em TypeScript puro. A interface valida a entrada, chama `engine.simular()` e desenha o resultado. Nada de regra fiscal fica em componente.

```ts
import { SoyPricingEngine } from '@/lib/domain';

const engine = new SoyPricingEngine({
  custoIndustria: 250, taxaFinanceiraDiaria: 0.0833,
  rendimentoFarelo: 0.76, rendimentoOleo: 0.185,
  margemPadrao: 0, comissaoPadrao: 0, pesoCargaTon: 37,
});

const r = engine.simular({
  dataOperacao: '2026-12-01',
  tipoOperacao: 'Intraestadual', estadoOrigem: 'MT', estadoDestino: 'MT',
  tipoVendedor: 'Produtor Rural PF', opcaoFunrural: 'Faturamento', contribuinteIbsCbs: false,
  precoFarelo: 1800, freteFarelo: 150, precoOleo: 6200, freteOleo: 180, icmsOleo: 12,
  tipoFrete: 'CIF', freteSoja: 90, diasFinanceiro: 30, outrosCustos: 10,
});

r.precoLiquidoSaca; // 107.71
r.codigos;          // { cfop: '5101', cst: '51', ... }
r.degraus;          // cada desconto, na ordem do cálculo
```

### Decisões de projeto

| Decisão | Motivo |
| --- | --- |
| Alíquotas em tabelas com data de início, não em constantes | Lei nova vira uma linha nova com a base legal ao lado. Simulações de datas passadas continuam corretas. |
| Um imposto por classe, atrás da interface `RegraImposto` (Strategy) | Incluir um tributo é criar uma classe e registrá-la, sem tocar no motor nem nos outros impostos. |
| IBS/CBS de 2026 marcado como "só destaque" | No ano de teste o valor aparece na nota mas é compensado, então não reduz a oferta. A regra já separa o que destaca do que desconta. |
| Alíquotas de IBS/CBS a partir de 2027 não estão cadastradas | As alíquotas de referência ainda dependem de definição. O sistema não inventa número. |
| Arredondamento para centavos só nos resultados | Evita somar erros de ponto flutuante ao longo da conta. |
| Configurações salvas lidas com valores padrão | Usuário novo ou documento antigo no Firestore não trava a calculadora. |

## Regras fiscais

| Tributo | Regra aplicada |
| --- | --- |
| Funrural, produtor PF | 1,50% até 31/03/2026 · 1,63% desde 01/04/2026 · 1,76% a partir de 01/03/2027 |
| Funrural, produtor PJ | 2,05% · 2,23% · 2,41% nas mesmas datas |
| Funrural pela folha | PF recolhe só o Senar (0,20%) sobre a venda; PJ não recolhe sobre a venda |
| ICMS | Interno: diferido (CST 51). Interestadual: 7% do Sul/Sudeste (exceto ES) para N, NE, CO e ES; 12% nos demais casos (CST 00) |
| IBS/CBS | 2026: 0,9% + 0,1% com redução de 60%, só destacados. Produtor com receita abaixo de R$ 3,6 milhões não destaca |

Detalhes e fontes em [`docs/business`](docs/business/projeto-valor-agro.md).

## Testes

```bash
npm test
```

35 testes cobrem o motor de cálculo: conversões e arredondamento, Funrural em cada vigência, matriz de ICMS por par de UFs, casos de IBS/CBS, CFOP e CST, e uma simulação completa conferida com a conta feita à mão. O CI roda checagem de tipos, testes e build a cada push.

## Como rodar

Requer Node.js 22+.

```bash
git clone https://github.com/WelliksonWester/valoragro.git
cd valoragro
npm install
npm run dev        # http://localhost:9002 (demonstração em /demo)
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes do motor de cálculo |
| `npm run lint` | Checagem de tipos |
| `npm run build` | Build de produção |

A configuração pública do Firebase já vem no código. Para usar outro projeto, defina `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` e `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`.

## Estrutura

```
src/
├── lib/domain/           motor de cálculo, regras de imposto, tabelas e testes
├── lib/documents/        geração dos PDFs (jsPDF)
├── components/valor-agro/ formulário, escada de preço, painéis e diálogos
├── app/                  rotas: início, /demo e /dashboard (histórico, configurações)
└── firebase/             autenticação e Firestore
docs/
├── business/             regras de negócio e fontes
└── diagrams/             diagramas PlantUML
```

## Limitações conhecidas

- O FETHAB (MT) aparece como aviso na nota, mas ainda não entra no cálculo.
- Operações de exportação (remessa com fim específico de exportação) não estão modeladas.
- CFOP e CST seguem a regra geral; alguns estados têm tratamento próprio para grãos.
- As alíquotas de 2027 seguem a LC 239/2026 e devem ser conferidas no texto oficial.

O ValorAgro é uma ferramenta de simulação e não substitui a análise de um contador.

## Próximos passos

- Comparar cenários lado a lado (CIF x FOB, destinos, prazos).
- Conta inversa: a partir do preço pedido pelo produtor, a margem que sobra.
- Exportar o histórico para planilha.

---

Desenvolvido por [Wellikson Wester](https://www.linkedin.com/in/welliksonwester).
