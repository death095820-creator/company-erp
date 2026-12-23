import type { Book } from "./types";
import { todayStr } from "./format";

export interface BackupFile {
  app: "ledger-erp";
  version: 3;
  exportedAt: string;
  lastUpdatedAt?: string;
  lastUpdatedBy?: string;
  scope: "active" | "all";
  user: { username: string; name: string };
  books: Book[];
}

export function handoverFilename(userName: string, iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  const y = safeDate.getFullYear();
  const m = String(safeDate.getMonth() + 1).padStart(2, "0");
  const day = String(safeDate.getDate()).padStart(2, "0");
  const hh = String(safeDate.getHours()).padStart(2, "0");
  const mm = String(safeDate.getMinutes()).padStart(2, "0");
  const safeUser = (userName || "未知使用者").trim().replace(/[\\/:*?"<>|\s]+/g, "_");
  return `流水帳交接_${y}-${m}-${day}_${hh}${mm}_${safeUser}.json`;
}

export function backupUpdatedAt(b: BackupFile): string {
  return b.lastUpdatedAt || b.exportedAt || "";
}

export function backupUpdatedBy(b: BackupFile): string {
  return b.lastUpdatedBy || b.user?.name || "未知使用者";
}

/** 示範性質的同步碼：把 JSON 做位元組 XOR 後再 base64 編碼（非真正加密） */
const KEY = "ledger-erp-demo-sync-2026";

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) {
    s += String.fromCharCode(...Array.from(bytes.subarray(i, i + CH)));
  }
  return btoa(s);
}

function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function encodeSyncCode(payload: BackupFile): string {
  const raw = new TextEncoder().encode(JSON.stringify(payload));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ KEY.charCodeAt(i % KEY.length) & 0xff;
  return "LXSYNC1." + bytesToB64(out);
}

export function decodeSyncCode(code: string): BackupFile {
  const trimmed = code.trim().replace(/\s+/g, "");
  const body = trimmed.startsWith("LXSYNC1.") ? trimmed.slice(8) : trimmed;
  if (!body) throw new Error("同步碼是空的");
  const bytes = b64ToBytes(body);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ (KEY.charCodeAt(i % KEY.length) & 0xff);
  const json = new TextDecoder().decode(out);
  const data = JSON.parse(json) as BackupFile;
  if (data?.app !== "ledger-erp" || !Array.isArray(data.books)) {
    throw new Error("同步碼格式不符，請確認是否完整複製");
  }
  return data;
}

export function validateBackup(data: unknown): BackupFile {
  const d = data as BackupFile;
  if (!d || d.app !== "ledger-erp" || !Array.isArray(d.books)) {
    throw new Error("備份檔格式不符（缺少 app: ledger-erp 或 books 欄位）");
  }
  return d;
}

export function downloadText(filename: string, text: string, mime = "application/json") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function escapeCSVCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

export function downloadCSV(filename: string, rows: string[][]) {
  const body = rows.map((r) => r.map((c) => escapeCSVCell(c)).join(",")).join("\r\n");
  const csv = "\uFEFF" + body;
  downloadText(filename, csv, "text/csv");
}

export interface BookCSVResult {
  filename: string;
  count: number;
  totalIncome: number;
  totalExpense: number;
  net: number;
}

/** 將目前帳套的全部收支交易明細匯出為 Excel 可直接開啟（含 UTF-8 BOM）的 CSV */
export function exportBookCSV(book: Book): BookCSVResult {
  const sorted = [...book.transactions].sort((a, b) => b.date.localeCompare(a.date));
  const accountMap = new Map(book.accounts.map((a) => [a.id, a.name]));

  let totalIncome = 0;
  let totalExpense = 0;

  const rows: string[][] = [
    ["帳套名稱", "日期", "類型", "分類", "項目", "帳戶", "記帳人", "金額", "備註"],
  ];

  for (const t of sorted) {
    if (t.type === "income") totalIncome += t.amount;
    else totalExpense += t.amount;

    rows.push([
      book.name,
      t.date,
      t.type === "income" ? "收入" : "支出",
      t.category,
      t.description,
      accountMap.get(t.accountId) ?? "（已刪除帳戶）",
      t.createdBy || "未標記",
      String(t.amount),
      t.note ?? "",
    ]);
  }

  const net = totalIncome - totalExpense;

  rows.push([]);
  rows.push(["帳套摘要", book.name, "", "", "", "", "總收入", String(totalIncome), `共 ${sorted.length} 筆交易`]);
  rows.push(["", "", "", "", "", "", "總支出", String(totalExpense), ""]);
  rows.push(["", "", "", "", "", "", "淨額", String(net), ""]);

  const safeBookName = (book.name || "未命名帳套").replace(/[\\/:*?"<>|]/g, "_");
  const filename = `${safeBookName}_完整明細_${todayStr()}.csv`;
  downloadCSV(filename, rows);

  return { filename, count: sorted.length, totalIncome, totalExpense, net };
}
