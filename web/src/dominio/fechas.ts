/** Días desde 1970 de una fecha AAAA-MM-DD, sin que influya la hora ni la zona. */
export const enDias = (fecha: string): number => Math.floor(Date.parse(`${fecha}T00:00:00Z`) / 86_400_000);
export const sumarDias = (fecha: string, n: number): string => new Date((enDias(fecha) + n) * 86_400_000).toISOString().slice(0, 10);
