/** Uma saca de soja tem 60 kg. */
export const SACA_KG = 60;

/** Arredonda para centavos, evitando erros de ponto flutuante como 0.1 + 0.2. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Converte um valor em R$/tonelada para R$/saca. */
export function tonToSaca(valuePerTon: number): number {
  return (valuePerTon / 1000) * SACA_KG;
}

/** Converte um valor em R$/saca para R$/tonelada. */
export function sacaToTon(valuePerSaca: number): number {
  return (valuePerSaca / SACA_KG) * 1000;
}

export function percent(base: number, aliquota: number): number {
  return base * (aliquota / 100);
}
