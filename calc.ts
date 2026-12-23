import type { AccountDef, AccountType, CategorySet, Transaction, TxType } from "./types";

export const DEFAULT_CATEGORIES: CategorySet = {
  income: ["薪資", "營業收入", "利息", "退稅", "其他收入"],
  expense: ["伙食", "交通", "房租", "水電", "娛樂", "醫療", "雜項", "購物"],
};

export interface AccountStat {
  account: AccountDef;
  income: number;
  expense: number;
  balance: number;
  count: number;
}

export interface TypeTotals {
  bankOpening: number;
  cashOpening: number;
  bankIncome: number;
  bankExpense: number;
  cashIncome: number;
  cashExpense: number;
  bankBalance: number;
  cashBalance: number;
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
}

/** 依帳戶清單彙總每個帳戶的期初、累計收入、累計支出與目前餘額 */
export function computeStats(accounts: AccountDef[], transactions: Transaction[]): AccountStat[] {
  const byAcc = new Map<string, { income: number; expense: number; count: number }>();
  for (const t of transactions) {
    const cur = byAcc.get(t.accountId) ?? { income: 0, expense: 0, count: 0 };
    if (t.type === "income") cur.income += t.amount;
    else cur.expense += t.amount;
    cur.count += 1;
    byAcc.set(t.accountId, cur);
  }
  return accounts.map((a) => {
    const s = byAcc.get(a.id) ?? { income: 0, expense: 0, count: 0 };
    return {
      account: a,
      income: s.income,
      expense: s.expense,
      count: s.count,
      balance: a.opening + s.income - s.expense,
    };
  });
}

/** 銀行類加總、現金類加總，不寫死帳戶數量 */
export function sumByType(stats: AccountStat[]): TypeTotals {
  const pick = (type: AccountType) => stats.filter((s) => s.account.type === type);
  const bank = pick("bank");
  const cash = pick("cash");
  const bankOpening = bank.reduce((a, s) => a + s.account.opening, 0);
  const cashOpening = cash.reduce((a, s) => a + s.account.opening, 0);
  const bankIncome = bank.reduce((a, s) => a + s.income, 0);
  const bankExpense = bank.reduce((a, s) => a + s.expense, 0);
  const cashIncome = cash.reduce((a, s) => a + s.income, 0);
  const cashExpense = cash.reduce((a, s) => a + s.expense, 0);
  const bankBalance = bankOpening + bankIncome - bankExpense;
  const cashBalance = cashOpening + cashIncome - cashExpense;
  return {
    bankOpening, cashOpening, bankIncome, bankExpense, cashIncome, cashExpense,
    bankBalance, cashBalance,
    totalBalance: bankBalance + cashBalance,
    totalIncome: bankIncome + cashIncome,
    totalExpense: bankExpense + cashExpense,
  };
}

export function accountBalance(account: AccountDef, transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.accountId === account.id)
    .reduce((a, t) => a + (t.type === "income" ? t.amount : -t.amount), account.opening);
}

export function countUsage(transactions: Transaction[], accountId: string): number {
  return transactions.filter((t) => t.accountId === accountId).length;
}

export function sumsOf(list: Transaction[]): { income: number; expense: number; net: number } {
  const income = list.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
  const expense = list.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);
  return { income, expense, net: income - expense };
}

export function groupByCat(list: Transaction[]): [string, number][] {
  const m = new Map<string, number>();
  list.forEach((t) => m.set(t.category, (m.get(t.category) || 0) + t.amount));
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
}

export function typeLabel(t: TxType): string {
  return t === "income" ? "收入" : "支出";
}
