export function fmt(n: number): string {
  return n.toLocaleString("zh-TW", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function fmtNT(n: number): string {
  return "NT$ " + fmt(n);
}

export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function monthKey(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  return `${y} 年 ${parseInt(m)} 月`;
}

export function shortMonth(m: number): string {
  return `${m}月`;
}

export function twDate(date: string): string {
  const [y, m, d] = date.split("-");
  return `${y}/${m}/${d}`;
}

export function fmtDateTime(iso?: string): string {
  if (!iso) return "尚無紀錄";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "尚無紀錄";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}