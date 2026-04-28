const euroFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
});

const euroIntFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

const pctFormatter = new Intl.NumberFormat('es-ES', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const numFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 2,
});

export const fmtEuro = (n: number | null | undefined, compact = false) =>
  (compact ? euroIntFormatter : euroFormatter).format(n ?? 0);

export const fmtPct = (n: number | null | undefined) =>
  pctFormatter.format((n ?? 0) / 100);

export const fmtNum = (n: number | null | undefined) => numFormatter.format(n ?? 0);

export const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const fmtDateShort = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
};

export const diaSemanaES = (n: number) =>
  ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][n] ?? '';

export const todayISO = () => new Date().toISOString().slice(0, 10);
