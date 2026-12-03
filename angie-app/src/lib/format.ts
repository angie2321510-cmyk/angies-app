// EXPORTS: fmtMoney, fmtSignedMoney, fmtWeight, fmtKcal, fmtPercent, fmtMinutes, clampNumber

export function fmtMoney(n: number): string {
  const v = Math.round(n * 100) / 100;
  const [int, dec] = v.toFixed(2).split('.');
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec === '00' ? withSep : `${withSep}.${dec}`;
}

export function fmtSignedMoney(n: number): string {
  if (n === 0) return '0';
  return `${n > 0 ? '+' : '-'}${fmtMoney(Math.abs(n))}`;
}

/** 斤，保留 1 位小数 */
export function fmtWeight(n: number): string {
  return n.toFixed(1);
}

export function fmtKcal(n: number): string {
  return String(Math.round(n));
}

/** 0.4567 -> 45.7% */
export function fmtPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return '0%';
  return `${(ratio * 100).toFixed(digits).replace(/\.0$/, '')}%`;
}

export function fmtMinutes(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return '';
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`;
}

export function clampNumber(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
