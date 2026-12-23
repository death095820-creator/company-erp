"use client";
import { useMemo } from "react";
import { useAppStore } from "./store";
import type { Book, User } from "./types";
import { computeStats, sumByType, type AccountStat, type TypeTotals } from "./calc";

const EMPTY_BOOK: Book = {
  id: "",
  name: "",
  accounts: [],
  transactions: [],
  categories: { income: [], expense: [] },
  createdAt: "",
};

export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** 取得目前登入使用者 + 目前帳套，並計算帳戶彙總 */
export function useActiveBook(): {
  user: User | null;
  book: Book;
  stats: AccountStat[];
  totals: TypeTotals;
} {
  const users = useAppStore((s) => s.users);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const user = users.find((u) => u.id === currentUserId) ?? null;
  const book = user?.books.find((b) => b.id === user.activeBookId) ?? user?.books[0] ?? EMPTY_BOOK;

  const stats = useMemo(
    () => computeStats(book.accounts, book.transactions),
    [book.accounts, book.transactions]
  );
  const totals = useMemo(() => sumByType(stats), [stats]);
  return { user, book, stats, totals };
}

export function accountNameOf(book: Book, accountId: string): string {
  return book.accounts.find((a) => a.id === accountId)?.name ?? "（已刪除帳戶）";
}

export function accountTypeOf(book: Book, accountId: string): "bank" | "cash" {
  return book.accounts.find((a) => a.id === accountId)?.type ?? "bank";
}
