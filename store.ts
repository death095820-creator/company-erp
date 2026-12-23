import { create } from "zustand";
import type { AccountDef, AccountType, Book, Transaction, TxType, User } from "./types";
import { DEFAULT_CATEGORIES } from "./calc";
import { uid } from "./format";
import { adminBook, defaultPersonalBook, defaultShopBook } from "./sample";
import type { BackupFile } from "./backup";

const STORAGE_KEY = "ledger-erp-v3";

interface PersistShape {
  users: User[];
  currentUserId: string | null;
}

export interface AppState {
  users: User[];
  currentUserId: string | null;
  hydrated: boolean;

  hydrate: () => void;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  register: (name: string, username: string, password: string) => { ok: boolean; error?: string };
  loginDemo: () => void;
  logout: () => void;

  setActiveBook: (bookId: string) => void;
  addBook: (name: string) => string;
  renameBook: (bookId: string, name: string) => void;
  deleteBook: (bookId: string) => void;

  addAccount: (name: string, type: AccountType, opening: number) => void;
  updateAccount: (accountId: string, patch: Partial<Pick<AccountDef, "name" | "type" | "opening">>) => void;
  deleteAccount: (accountId: string) => void;

  addTransaction: (tx: Omit<Transaction, "id">) => void;
  updateTransaction: (txId: string, tx: Omit<Transaction, "id">) => void;
  deleteTransaction: (txId: string) => void;
  addCategory: (type: TxType, name: string) => void;

  exportBackup: (scope: "active" | "all") => BackupFile;
  importBackup: (data: BackupFile, mode: "replace" | "merge") => { books: number; added: number; skipped: number };
  applySyncCode: (data: BackupFile, mode: "replace" | "merge") => { books: number; added: number; skipped: number };
  markHandoverDone: (at?: string) => void;
  touchSync: () => void;
  resetDemoData: () => void;
  clearDevice: () => void;
}

export function currentUserOf(s: { users: User[]; currentUserId: string | null }): User | null {
  return s.users.find((u) => u.id === s.currentUserId) ?? null;
}

export function activeBookOf(s: { users: User[]; currentUserId: string | null }): Book | null {
  const u = currentUserOf(s);
  if (!u) return null;
  return u.books.find((b) => b.id === u.activeBookId) ?? u.books[0] ?? null;
}

function blankBook(name: string): Book {
  return {
    id: uid(),
    name,
    accounts: [
      { id: uid(), name: "銀行帳戶", type: "bank", opening: 0 },
      { id: uid(), name: "現金", type: "cash", opening: 0 },
    ],
    transactions: [],
    categories: DEFAULT_CATEGORIES,
    createdAt: new Date().toISOString(),
  };
}

function makeUser(name: string, username: string, password: string, books: Book[]): User {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name,
    username,
    password,
    books,
    activeBookId: books[0]?.id ?? "",
    lastUpdatedAt: now,
    lastUpdatedBy: name,
    pendingChangesCount: 0,
    createdAt: now,
  };
}

function seedUsers(): User[] {
  const demo = makeUser("林小美", "demo", "demo1234", [defaultPersonalBook(), defaultShopBook()]);
  demo.lastSyncAt = "2026-12-20T09:30:00.000Z";
  demo.lastUpdatedAt = "2026-12-22T17:45:00.000Z";
  demo.lastUpdatedBy = "王志豪";
  demo.lastHandoverAt = "2026-12-22T17:45:00.000Z";
  demo.lastHandoverBy = "王志豪";
  demo.pendingChangesCount = 0;
  const admin = makeUser("陳大明", "admin", "admin123", [adminBook()]);
  admin.lastUpdatedAt = "2026-12-19T16:20:00.000Z";
  admin.lastUpdatedBy = "陳大明";
  admin.lastHandoverAt = "2026-12-19T16:20:00.000Z";
  admin.lastHandoverBy = "陳大明";
  admin.pendingChangesCount = 0;
  return [demo, admin];
}

function normalizeUsers(users: User[]): User[] {
  const fallbackMembers = ["林小美", "陳大明", "王志豪"];
  return users.map((u) => {
    const books = (u.books ?? []).map((b) => ({
      ...b,
      transactions: (b.transactions ?? []).map((t, idx) =>
        t.createdBy ? t : { ...t, createdBy: fallbackMembers[idx % fallbackMembers.length] }
      ),
    }));
    return {
      ...u,
      books,
      lastUpdatedAt: u.lastUpdatedAt ?? u.lastSyncAt ?? u.createdAt ?? new Date().toISOString(),
      lastUpdatedBy: u.lastUpdatedBy ?? u.name,
      pendingChangesCount: typeof u.pendingChangesCount === "number" ? u.pendingChangesCount : 0,
    };
  });
}

function writePersist(users: User[], currentUserId: string | null) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ users, currentUserId }));
  } catch {
    /* 儲存空間已滿時忽略 */
  }
}

export const useAppStore = create<AppState>((set, get) => {
  /** 對目前使用者的目前帳套套用變更，並寫回 localStorage（同時累計未交接異動數與最後更新資訊） */
  function mutateBook(fn: (book: Book, user: User) => Book) {
    const { users, currentUserId } = get();
    const user = users.find((u) => u.id === currentUserId);
    if (!user) return;
    const book = user.books.find((b) => b.id === user.activeBookId) ?? user.books[0];
    if (!book) return;
    const nextBook = fn(book, user);
    if (nextBook === book) return;
    const now = new Date().toISOString();
    const nextBooks = user.books.map((b) => (b.id === book.id ? nextBook : b));
    const nextUsers = users.map((u) =>
      u.id === user.id
        ? {
            ...u,
            books: nextBooks,
            activeBookId: book.id,
            lastUpdatedAt: now,
            lastUpdatedBy: u.name,
            pendingChangesCount: (u.pendingChangesCount ?? 0) + 1,
          }
        : u
    );
    writePersist(nextUsers, currentUserId);
    set({ users: nextUsers });
  }

  /** 匯入 / 同步：replace 覆蓋全部帳套；merge 以交易 id 去重合併 */
  function mergeIncoming(data: BackupFile, mode: "replace" | "merge") {
    const { users, currentUserId } = get();
    const user = users.find((u) => u.id === currentUserId);
    if (!user) return { books: 0, added: 0, skipped: 0 };

    const incoming: Book[] = (data.books ?? []).map((b) => ({
      ...b,
      id: b.id || uid(),
      name: b.name || "未命名帳套",
      accounts: (b.accounts ?? []).map((a) => ({ ...a })),
      transactions: (b.transactions ?? []).map((t) => ({ ...t })),
      categories: b.categories ?? DEFAULT_CATEGORIES,
    }));

    let nextBooks: Book[];
    let added = 0;
    let skipped = 0;

    if (mode === "replace") {
      nextBooks = incoming.length > 0 ? incoming : user.books;
      nextBooks.forEach((b) => (added += b.transactions.length));
    } else {
      nextBooks = user.books.map((b) => ({ ...b, transactions: [...b.transactions] }));
      for (const inc of incoming) {
        const existing = nextBooks.find((b) => b.id === inc.id);
        if (existing) {
          const ids = new Set(existing.transactions.map((t) => t.id));
          const accIds = new Set(existing.accounts.map((a) => a.id));
          for (const t of inc.transactions) {
            if (ids.has(t.id)) skipped += 1;
            else {
              existing.transactions.push(t);
              added += 1;
            }
          }
          for (const a of inc.accounts) {
            if (!accIds.has(a.id)) existing.accounts.push(a);
          }
          // 補上分類
          const incCats = inc.categories ?? DEFAULT_CATEGORIES;
          existing.categories = {
            income: Array.from(new Set([...existing.categories.income, ...incCats.income])),
            expense: Array.from(new Set([...existing.categories.expense, ...incCats.expense])),
          };
        } else {
          const names = new Set(nextBooks.map((b) => b.name));
          let nm = inc.name;
          let n = 2;
          while (names.has(nm)) nm = `${inc.name}（${n++}）`;
          nextBooks.push({ ...inc, name: nm });
          added += inc.transactions.length;
        }
      }
    }

    const now = new Date().toISOString();
    const incomingTime = data.lastUpdatedAt || data.exportedAt || now;
    const incomingBy = data.lastUpdatedBy || data.user?.name || user.name;

    const nextUsers = users.map((u) =>
      u.id === user.id
        ? {
            ...u,
            books: nextBooks,
            activeBookId: mode === "replace" ? nextBooks[0]?.id ?? u.activeBookId : u.activeBookId,
            lastSyncAt: now,
            lastUpdatedAt: mode === "replace" ? incomingTime : now,
            lastUpdatedBy: mode === "replace" ? incomingBy : u.name,
            pendingChangesCount: mode === "replace" ? 0 : (u.pendingChangesCount ?? 0) + (added > 0 ? 1 : 0),
          }
        : u
    );
    writePersist(nextUsers, currentUserId);
    set({ users: nextUsers });
    return { books: incoming.length, added, skipped };
  }

  return {
    users: [],
    currentUserId: null,
    hydrated: false,

    hydrate: () => {
      if (get().hydrated) return;
      if (typeof window === "undefined") return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          const data = JSON.parse(raw) as PersistShape;
          if (Array.isArray(data.users) && data.users.length > 0) {
            const normalized = normalizeUsers(data.users);
            set({ users: normalized, currentUserId: data.currentUserId ?? null, hydrated: true });
            return;
          }
        } catch {
          /* 資料毀損 → 重建種子帳號 */
        }
      }
      const users = seedUsers();
      writePersist(users, null);
      set({ users, currentUserId: null, hydrated: true });
    },

    login: (username, password) => {
      const uname = username.trim().toLowerCase();
      if (!uname || !password) return { ok: false, error: "請輸入帳號與密碼" };
      const user = get().users.find((u) => u.username.toLowerCase() === uname);
      if (!user) return { ok: false, error: "找不到此帳號，請先註冊或使用示範帳號" };
      if (user.password !== password) return { ok: false, error: "密碼不正確（密碼僅在本機比對）" };
      writePersist(get().users, user.id);
      set({ currentUserId: user.id });
      return { ok: true };
    },

    register: (name, username, password) => {
      const uname = username.trim().toLowerCase();
      if (!name.trim()) return { ok: false, error: "請輸入名稱" };
      if (!/^[a-zA-Z0-9_.-]{3,}$/.test(uname)) return { ok: false, error: "帳號需為 3 個以上英數字" };
      if (password.length < 6) return { ok: false, error: "密碼至少需 6 個字元" };
      if (get().users.some((u) => u.username.toLowerCase() === uname)) {
        return { ok: false, error: "此帳號已被使用" };
      }
      const user = makeUser(name.trim(), uname, password, [blankBook("我的帳套")]);
      const users = [...get().users, user];
      writePersist(users, user.id);
      set({ users, currentUserId: user.id });
      return { ok: true };
    },

    loginDemo: () => {
      const demo = get().users.find((u) => u.username.toLowerCase() === "demo");
      if (!demo) return;
      writePersist(get().users, demo.id);
      set({ currentUserId: demo.id });
    },

    logout: () => {
      writePersist(get().users, null);
      set({ currentUserId: null });
    },

    setActiveBook: (bookId) => {
      const { users, currentUserId } = get();
      const nextUsers = users.map((u) => (u.id === currentUserId ? { ...u, activeBookId: bookId } : u));
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    addBook: (name) => {
      const nm = name.trim() || "新帳套";
      const book = blankBook(nm);
      const { users, currentUserId } = get();
      const now = new Date().toISOString();
      const nextUsers = users.map((u) =>
        u.id === currentUserId
          ? {
              ...u,
              books: [...u.books, book],
              activeBookId: book.id,
              lastUpdatedAt: now,
              lastUpdatedBy: u.name,
              pendingChangesCount: (u.pendingChangesCount ?? 0) + 1,
            }
          : u
      );
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
      return book.id;
    },

    renameBook: (bookId, name) => {
      const nm = name.trim();
      if (!nm) return;
      const { users, currentUserId } = get();
      const now = new Date().toISOString();
      const nextUsers = users.map((u) =>
        u.id === currentUserId
          ? {
              ...u,
              books: u.books.map((b) => (b.id === bookId ? { ...b, name: nm } : b)),
              lastUpdatedAt: now,
              lastUpdatedBy: u.name,
              pendingChangesCount: (u.pendingChangesCount ?? 0) + 1,
            }
          : u
      );
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    deleteBook: (bookId) => {
      const { users, currentUserId } = get();
      const now = new Date().toISOString();
      const nextUsers = users.map((u) => {
        if (u.id !== currentUserId || u.books.length <= 1) return u;
        const books = u.books.filter((b) => b.id !== bookId);
        const activeBookId = books.some((b) => b.id === u.activeBookId) ? u.activeBookId : books[0].id;
        return {
          ...u,
          books,
          activeBookId,
          lastUpdatedAt: now,
          lastUpdatedBy: u.name,
          pendingChangesCount: (u.pendingChangesCount ?? 0) + 1,
        };
      });
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    addAccount: (name, type, opening) =>
      mutateBook((book) => ({
        ...book,
        accounts: [...book.accounts, { id: uid(), name: name.trim() || "新帳戶", type, opening }],
      })),

    updateAccount: (accountId, patch) =>
      mutateBook((book) => ({
        ...book,
        accounts: book.accounts.map((a) =>
          a.id === accountId
            ? { ...a, ...patch, name: patch.name !== undefined ? patch.name.trim() || a.name : a.name }
            : a
        ),
      })),

    deleteAccount: (accountId) =>
      mutateBook((book) => {
        if (book.accounts.length <= 1) return book;
        const remaining = book.accounts.filter((a) => a.id !== accountId);
        return {
          ...book,
          accounts: remaining,
          transactions: book.transactions.filter((t) => t.accountId !== accountId),
        };
      }),

    addTransaction: (tx) =>
      mutateBook((book, user) => ({
        ...book,
        transactions: [
          ...book.transactions,
          { ...tx, id: uid(), createdBy: tx.createdBy || user.name },
        ],
      })),

    updateTransaction: (txId, tx) =>
      mutateBook((book, user) => ({
        ...book,
        transactions: book.transactions.map((t) =>
          t.id === txId
            ? {
                ...tx,
                id: txId,
                createdBy: t.createdBy || tx.createdBy || user.name,
                updatedBy: user.name,
              }
            : t
        ),
      })),

    deleteTransaction: (txId) =>
      mutateBook((book) => ({ ...book, transactions: book.transactions.filter((t) => t.id !== txId) })),

    addCategory: (type, name) =>
      mutateBook((book) =>
        book.categories[type].includes(name)
          ? book
          : { ...book, categories: { ...book.categories, [type]: [...book.categories[type], name] } }
      ),

    exportBackup: (scope) => {
      const user = currentUserOf(get());
      const books =
        scope === "active"
          ? [activeBookOf(get())].filter((b): b is Book => Boolean(b))
          : user?.books ?? [];
      const now = new Date().toISOString();
      const updatedBy = user?.name || user?.lastUpdatedBy || "未知使用者";
      return {
        app: "ledger-erp",
        version: 3,
        exportedAt: now,
        lastUpdatedAt: now,
        lastUpdatedBy: updatedBy,
        scope,
        user: { username: user?.username ?? "", name: user?.name ?? "" },
        books,
      };
    },

    importBackup: (data, mode) => mergeIncoming(data, mode),
    applySyncCode: (data, mode) => mergeIncoming(data, mode),

    markHandoverDone: (at) => {
      const { users, currentUserId } = get();
      const now = at || new Date().toISOString();
      const nextUsers = users.map((u) =>
        u.id === currentUserId
          ? {
              ...u,
              lastSyncAt: now,
              lastUpdatedAt: now,
              lastUpdatedBy: u.name,
              lastHandoverAt: now,
              lastHandoverBy: u.name,
              pendingChangesCount: 0,
            }
          : u
      );
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    touchSync: () => {
      const { users, currentUserId } = get();
      const nextUsers = users.map((u) =>
        u.id === currentUserId ? { ...u, lastSyncAt: new Date().toISOString() } : u
      );
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    resetDemoData: () => {
      const { users, currentUserId } = get();
      const now = new Date().toISOString();
      const nextUsers = users.map((u) => {
        if (u.id !== currentUserId) return u;
        const books =
          u.username === "admin" ? [adminBook()] : [defaultPersonalBook(), defaultShopBook()];
        return {
          ...u,
          books,
          activeBookId: books[0].id,
          lastUpdatedAt: now,
          lastUpdatedBy: u.name,
          pendingChangesCount: 0,
        };
      });
      writePersist(nextUsers, currentUserId);
      set({ users: nextUsers });
    },

    clearDevice: () => {
      if (typeof window === "undefined") return;
      localStorage.removeItem(STORAGE_KEY);
      set({ users: [], currentUserId: null, hydrated: false });
      get().hydrate();
    },
  };
});
