import { z } from 'zod';
import type { ResultadoSimulacao } from '@/lib/domain';

/** Parâmetros da indústria. Ficam salvos por usuário em Configurações. */
export const userSettingsSchema = z.object({
  custoIndustria: z.number().min(0),
  taxaFinanceiraDiaria: z.number().min(0),
  rendimentoFarelo: z.number().min(0).max(1),
  rendimentoOleo: z.number().min(0).max(1),
  margemPadrao: z.number().min(0).max(100),
  comissaoPadrao: z.number().min(0).max(100),
  pesoCargaTon: z.number().positive(),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;

/** Valores padrão, usados por quem ainda não salvou as configurações e no modo demonstração. */
export const DEFAULT_SETTINGS: UserSettings = {
  custoIndustria: 250,
  taxaFinanceiraDiaria: 0.0833,
  rendimentoFarelo: 0.76,
  rendimentoOleo: 0.185,
  margemPadrao: 0,
  comissaoPadrao: 0,
  pesoCargaTon: 37,
};

/** Lê as configurações salvas aceitando documentos antigos ou incompletos. */
export function parseSettings(raw: unknown): UserSettings {
  const result = userSettingsSchema.partial().safeParse(raw ?? {});
  return result.success ? { ...DEFAULT_SETTINGS, ...result.data } : DEFAULT_SETTINGS;
}

const hoje = () => new Date().toISOString().slice(0, 10);

export const calculatorSchema = z.object({
  identificacao: z.string().trim().min(1, 'Dê um nome para a carga antes de salvar.'),
  dataOperacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data da operação.'),
  tipoOperacao: z.enum(['Intraestadual', 'Interestadual']),
  tipoVendedor: z.enum(['Produtor Rural PF', 'Produtor Rural PJ', 'Comerciante']),
  opcaoFunrural: z.enum(['Faturamento', 'Folha']),
  contribuinteIbsCbs: z.boolean(),
  estadoOrigem: z.string().length(2),
  estadoDestino: z.string().length(2),
  precoFarelo: z.number().min(0, 'O preço não pode ser negativo.'),
  freteFarelo: z.number().min(0, 'O frete não pode ser negativo.'),
  precoOleo: z.number().min(0, 'O preço não pode ser negativo.'),
  freteOleo: z.number().min(0, 'O frete não pode ser negativo.'),
  icmsOleo: z.number().min(0).max(100),
  diasFinanceiro: z.number().int().min(0),
  tipoFrete: z.enum(['CIF', 'FOB']),
  freteSoja: z.number().min(0),
  outrosCustos: z.number().min(0),
});

export type CalculatorFormValues = z.infer<typeof calculatorSchema>;

export const defaultCalculatorValues = (): CalculatorFormValues => ({
  identificacao: '',
  dataOperacao: hoje(),
  tipoOperacao: 'Intraestadual',
  tipoVendedor: 'Produtor Rural PF',
  opcaoFunrural: 'Faturamento',
  contribuinteIbsCbs: false,
  estadoOrigem: 'MT',
  estadoDestino: 'MT',
  precoFarelo: 0,
  freteFarelo: 0,
  precoOleo: 0,
  freteOleo: 0,
  icmsOleo: 12,
  diasFinanceiro: 0,
  tipoFrete: 'CIF',
  freteSoja: 0,
  outrosCustos: 0,
});

/** Valores de exemplo para o modo demonstração e a tela inicial. */
export const exemploCalculatorValues = (): CalculatorFormValues => ({
  ...defaultCalculatorValues(),
  identificacao: 'Exemplo: soja de Sorriso para Rondonópolis',
  precoFarelo: 1800,
  freteFarelo: 150,
  precoOleo: 6200,
  freteOleo: 180,
  icmsOleo: 12,
  diasFinanceiro: 30,
  freteSoja: 90,
  outrosCustos: 10,
});

/** Simulação salva. Registros sem o campo versao usam o formato de resultado antigo. */
export interface SavedCalculation {
  id: string;
  versao?: 2;
  identificacao: string;
  data: Record<string, unknown>;
  results: ResultadoSimulacao | LegacyResults;
  createdAt: string;
}

export interface LegacyResults {
  precoBrutoSaca: number;
  precoLiquidoFinalSaca: number;
  liquidoFinalSaca: number;
  impostosSaca: number;
}

export function isResultadoV2(r: SavedCalculation['results']): r is ResultadoSimulacao {
  return 'degraus' in r;
}

export function precoLiquidoSalvo(c: SavedCalculation): number {
  return isResultadoV2(c.results) ? c.results.precoLiquidoSaca : c.results.precoLiquidoFinalSaca;
}
