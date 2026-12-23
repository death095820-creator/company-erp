export type TxType = "income" | "expense";
export type AccountType = "bank" | "cash";

export interface AccountDef {
  id: string;
  name: string;
  type: AccountType;
  opening: number;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TxType;
  category: string;
  description: string;
  amount: number;
  accountId: string;
  note?: string;
  createdBy?: string; // 記帳人
  updatedBy?: string; // 最後編輯人
}

export interface CategorySet {
  income: string[];
  expense: string[];
}

/** 帳套（一本帳／一間公司） */
export interface Book {
  id: string;
  name: string;
  accounts: AccountDef[];
  transactions: Transaction[];
  categories: CategorySet;
  createdAt: string;
}

export interface User {
  id: string;
  username: string;
  password: string; // 僅本機比對，非真實驗證
  name: string;
  books: Book[];
  activeBookId: string;
  lastSyncAt?: string;
  lastUpdatedAt?: string; // 最後資料更新時間 (ISO)
  lastUpdatedBy?: string; // 最後更新人
  lastHandoverAt?: string; // 上次匯出交接檔時間 (ISO)
  lastHandoverBy?: string; // 上次交接人
  pendingChangesCount?: number; // 尚未匯出交接的異動筆數
  createdAt: string;
}
