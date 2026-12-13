# ValorAgro – Bússola do Projeto

## 1. Visão geral
O ValorAgro calcula quanto a indústria pode pagar pela saca de soja a partir do valor dos subprodutos (paridade de esmagamento), descontando custos e aplicando os tributos vigentes na data da venda.

## 2. Regras de negócio (esmagamento)
* Rendimento padrão: farelo 76% e óleo 18,5% (configurável).
* Valor base por tonelada: `(preço farelo − frete farelo) × 0,76 + (preço óleo − frete óleo) × 0,185`.
* Do valor base saem frete da soja (CIF), custo industrial, ICMS pago na venda do óleo, custo financeiro do prazo e classificação. Margem e comissão incidem sobre o que sobra.

## 3. Tributação (por data de vigência)
| Tributo | Regra |
| --- | --- |
| Funrural PF (venda) | 1,50% até 31/03/2026 · 1,63% desde 01/04/2026 · 1,76% a partir de 01/03/2027 |
| Funrural PJ (venda) | 2,05% até 31/03/2026 · 2,23% desde 01/04/2026 · 2,41% a partir de 01/03/2027 |
| Funrural pela folha | PF paga só o Senar (0,20%) sobre a venda; PJ não paga sobre a venda |
| ICMS | Interno: diferido (CST 51). Interestadual: 7% do Sul/Sudeste (exceto ES) para N/NE/CO/ES, 12% nos demais casos (CST 00) |
| IBS/CBS | 2026: 0,9% + 0,1% de teste, com redução de 60% para produto in natura, só destacados na nota. Produtor não contribuinte (receita < R$ 3,6 mi) não destaca |

As alíquotas de 2027 seguem a LC 239/2026 e devem ser conferidas no texto oficial antes de uso em produção.
