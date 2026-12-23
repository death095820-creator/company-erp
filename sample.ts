import type { Book, Transaction, TxType } from "./types";
import { DEFAULT_CATEGORIES } from "./calc";
import { uid } from "./format";

const TEAM_MEMBERS = ["林小美", "陳大明", "王志豪"] as const;

function tx(
  idc: number,
  date: string,
  type: TxType,
  category: string,
  description: string,
  amount: number,
  accountId: string,
  note?: string,
  createdBy?: string
): Transaction {
  return {
    id: `s${idc}`,
    date,
    type,
    category,
    description,
    amount,
    accountId,
    note,
    createdBy: createdBy ?? TEAM_MEMBERS[idc % TEAM_MEMBERS.length],
  };
}

export function samplePersonal(): Transaction[] {
  const out: Transaction[] = [];
  let i = 0;
  const p = (...args: [string, TxType, string, string, number, string, string?]) => {
    out.push(tx(i++, ...args));
  };
  const B = "acc-cathay";
  const T = "acc-taishin";
  const C = "acc-cash";

  // 1 月
  p("2026-01-02", "income", "薪資", "一月薪資入帳", 68000, B);
  p("2026-01-03", "expense", "房租", "一月房租", 18000, B);
  p("2026-01-04", "expense", "水電", "一月水電費", 3200, T);
  p("2026-01-05", "expense", "伙食", "日常餐費", 4200, C);
  p("2026-01-08", "expense", "交通", "捷運通勤", 1250, C);
  p("2026-01-10", "expense", "娛樂", "電影票", 800, C);
  p("2026-01-15", "income", "利息", "定存利息", 320, T);
  p("2026-01-18", "income", "其他收入", "現金代墊回收", 5000, C);
  p("2026-01-20", "expense", "購物", "採買日用品", 2300, C);

  // 2 月
  p("2026-02-02", "income", "薪資", "二月薪資入帳", 68000, B);
  p("2026-02-03", "expense", "房租", "二月房租", 18000, B);
  p("2026-02-05", "expense", "水電", "二月水電費", 2980, T);
  p("2026-02-06", "expense", "伙食", "年節餐費", 6800, C);
  p("2026-02-10", "expense", "交通", "高鐵返鄉", 1490, B);
  p("2026-02-14", "expense", "娛樂", "情人節晚餐", 2600, C);
  p("2026-02-20", "expense", "醫療", "感冒看診", 550, C);

  // 3 月
  p("2026-03-02", "income", "薪資", "三月薪資入帳", 68000, B);
  p("2026-03-03", "expense", "房租", "三月房租", 18000, B);
  p("2026-03-05", "expense", "水電", "三月水電費", 3100, T);
  p("2026-03-08", "expense", "伙食", "日常餐費", 5100, C);
  p("2026-03-12", "expense", "交通", "機車保養", 1200, C);
  p("2026-03-18", "income", "營業收入", "接案收入", 15000, T);
  p("2026-03-22", "income", "其他收入", "現金紅包", 3600, C);
  p("2026-03-25", "expense", "購物", "春季衣物", 3800, C);

  // 4 月
  p("2026-04-02", "income", "薪資", "四月薪資入帳", 68000, B);
  p("2026-04-03", "expense", "房租", "四月房租", 18000, B);
  p("2026-04-05", "expense", "水電", "四月水電費", 3050, T);
  p("2026-04-08", "expense", "伙食", "日常餐費", 4900, C);
  p("2026-04-15", "expense", "醫療", "健檢費用", 1800, B);
  p("2026-04-22", "income", "退稅", "綜所稅退稅", 4200, T);

  // 5 月
  p("2026-05-02", "income", "薪資", "五月薪資入帳", 68000, B);
  p("2026-05-03", "expense", "房租", "五月房租", 18000, B);
  p("2026-05-05", "expense", "水電", "五月水電費", 3300, T);
  p("2026-05-08", "expense", "伙食", "日常餐費", 5300, C);
  p("2026-05-20", "expense", "娛樂", "演唱會門票", 3800, T);
  p("2026-05-28", "expense", "雜項", "禮金", 2000, C);

  // 6 月
  p("2026-06-02", "income", "薪資", "六月薪資入帳", 68000, B);
  p("2026-06-03", "expense", "房租", "六月房租", 18000, B);
  p("2026-06-05", "expense", "水電", "六月水電費", 3450, T);
  p("2026-06-08", "expense", "伙食", "日常餐費", 5600, C);
  p("2026-06-12", "income", "其他收入", "現金代墊回收", 4200, C);
  p("2026-06-15", "income", "營業收入", "接案收入", 22000, T);
  p("2026-06-20", "expense", "交通", "加油", 950, C);

  // 7 月
  p("2026-07-02", "income", "薪資", "七月薪資入帳", 68000, B);
  p("2026-07-03", "expense", "房租", "七月房租", 18000, B);
  p("2026-07-05", "expense", "水電", "七月水電費", 3800, T);
  p("2026-07-08", "expense", "伙食", "日常餐費", 6100, C);
  p("2026-07-18", "expense", "娛樂", "暑假旅遊", 12000, T);

  // 8 月
  p("2026-08-02", "income", "薪資", "八月薪資入帳", 68000, B);
  p("2026-08-03", "expense", "房租", "八月房租", 18000, B);
  p("2026-08-05", "expense", "水電", "八月水電費", 3650, T);
  p("2026-08-08", "expense", "伙食", "日常餐費", 5800, C);
  p("2026-08-15", "expense", "購物", "筆電維修", 4500, B);

  // 9 月
  p("2026-09-02", "income", "薪資", "九月薪資入帳", 68000, B);
  p("2026-09-03", "expense", "房租", "九月房租", 18000, B);
  p("2026-09-05", "expense", "水電", "九月水電費", 3200, T);
  p("2026-09-08", "expense", "伙食", "日常餐費", 5200, C);
  p("2026-09-15", "income", "利息", "定存利息", 380, T);
  p("2026-09-20", "expense", "醫療", "牙科檢查", 1500, C);

  // 10 月
  p("2026-10-02", "income", "薪資", "十月薪資入帳", 68000, B);
  p("2026-10-03", "expense", "房租", "十月房租", 18000, B);
  p("2026-10-05", "expense", "水電", "十月水電費", 3150, T);
  p("2026-10-08", "expense", "伙食", "日常餐費", 5400, C);
  p("2026-10-10", "expense", "娛樂", "國慶連假出遊", 6800, T);

  // 11 月
  p("2026-11-02", "income", "薪資", "十一月薪資入帳", 68000, B);
  p("2026-11-03", "expense", "房租", "十一月房租", 18000, B);
  p("2026-11-05", "expense", "水電", "十一月水電費", 3300, T);
  p("2026-11-08", "expense", "伙食", "日常餐費", 5900, C);
  p("2026-11-11", "expense", "購物", "雙十一購物", 8200, B);

  // 12 月
  p("2026-12-02", "income", "薪資", "十二月薪資入帳", 68000, B);
  p("2026-12-03", "expense", "房租", "十二月房租", 18000, B);
  p("2026-12-05", "expense", "水電", "十二月水電費", 3450, T);
  p("2026-12-08", "expense", "伙食", "日常餐費", 6200, C);
  p("2026-12-15", "income", "營業收入", "年終接案", 30000, T);
  p("2026-12-20", "expense", "娛樂", "尾牙聚餐", 3500, C);
  p("2026-12-22", "expense", "購物", "聖誕禮物", 2800, C);

  return out;
}

export function sampleShop(): Transaction[] {
  const out: Transaction[] = [];
  let i = 0;
  const p = (...args: [string, TxType, string, string, number, string, string?]) => {
    out.push(tx(i++, ...args));
  };
  const B = "shop-taishin";
  const C = "shop-cash";

  p("2026-09-01", "income", "營業收入", "店面開幕首日營收", 18600, C);
  p("2026-09-02", "expense", "雜項", "開幕宣傳單印刷", 2400, B);
  p("2026-09-05", "income", "營業收入", "週末營收", 24300, C);
  p("2026-09-08", "expense", "水電", "店內電費", 2100, B);
  p("2026-09-12", "income", "營業收入", "平日營收", 11200, C);
  p("2026-09-15", "expense", "購物", "進貨（飲料原物料）", 16500, B);
  p("2026-09-20", "expense", "房租", "店面租金", 28000, B);
  p("2026-09-22", "income", "營業收入", "平日營收", 9800, C);

  p("2026-10-03", "income", "營業收入", "連假營收", 31200, C);
  p("2026-10-08", "expense", "購物", "進貨（飲料原物料）", 18200, B);
  p("2026-10-15", "expense", "水電", "店內電費", 2350, B);
  p("2026-10-20", "expense", "房租", "店面租金", 28000, B);
  p("2026-10-25", "income", "營業收入", "月結營收", 24800, C);

  p("2026-11-02", "income", "營業收入", "週末營收", 22600, C);
  p("2026-11-06", "expense", "購物", "進貨（飲料原物料）", 17400, B);
  p("2026-11-12", "expense", "雜項", "POS 系統月費", 1200, B);
  p("2026-11-20", "expense", "房租", "店面租金", 28000, B);
  p("2026-11-26", "income", "營業收入", "月結營收", 26300, C);

  p("2026-12-01", "income", "營業收入", "聖誕檔期營收", 33400, C);
  p("2026-12-06", "expense", "購物", "進貨（飲料原物料）", 19800, B);
  p("2026-12-15", "expense", "水電", "店內電費", 2600, B);
  p("2026-12-18", "expense", "雜項", "員工尾牙", 5600, B);
  p("2026-12-20", "expense", "房租", "店面租金", 28000, B);
  p("2026-12-26", "income", "營業收入", "月結營收", 28900, C);

  return out;
}

function newBook(name: string, accounts: Book["accounts"], transactions: Transaction[]): Book {
  return {
    id: uid(),
    name,
    accounts,
    transactions,
    categories: DEFAULT_CATEGORIES,
    createdAt: new Date().toISOString(),
  };
}

export function defaultPersonalBook(): Book {
  return newBook(
    "個人帳",
    [
      { id: "acc-cathay", name: "國泰銀行", type: "bank", opening: 180000 },
      { id: "acc-taishin", name: "台新銀行", type: "bank", opening: 70000 },
      { id: "acc-cash", name: "現金", type: "cash", opening: 12000 },
    ],
    samplePersonal()
  );
}

export function defaultShopBook(): Book {
  return newBook(
    "店面帳",
    [
      { id: "shop-taishin", name: "台新銀行－店面", type: "bank", opening: 90000 },
      { id: "shop-cash", name: "店面零用金", type: "cash", opening: 8000 },
    ],
    sampleShop()
  );
}

/** admin 的帳本：以不同期初與少量交易示意 */
export function adminBook(): Book {
  const list: Transaction[] = [];
  let i = 0;
  const p = (...args: [string, TxType, string, string, number, string, string?]) => {
    list.push(tx(i++, ...args));
  };
  p("2026-10-01", "income", "薪資", "十月薪資入帳", 82000, "adm-post");
  p("2026-10-04", "expense", "房租", "十月房租", 22000, "adm-post");
  p("2026-10-06", "expense", "伙食", "家庭採買", 6300, "adm-cash");
  p("2026-10-12", "expense", "水電", "十月水電費", 2800, "adm-post");
  p("2026-11-01", "income", "薪資", "十一月薪資入帳", 82000, "adm-post");
  p("2026-11-04", "expense", "房租", "十一月房租", 22000, "adm-post");
  p("2026-11-09", "expense", "交通", "計程車", 780, "adm-cash");
  p("2026-11-18", "income", "利息", "郵局利息", 240, "adm-post");
  p("2026-12-01", "income", "薪資", "十二月薪資入帳", 82000, "adm-post");
  p("2026-12-04", "expense", "房租", "十二月房租", 22000, "adm-post");
  p("2026-12-10", "expense", "醫療", "疫苗接種", 1200, "adm-cash");
  p("2026-12-19", "expense", "購物", "年終家電", 9800, "adm-post");

  return newBook(
    "管理部帳",
    [
      { id: "adm-post", name: "郵局", type: "bank", opening: 150000 },
      { id: "adm-cash", name: "現金", type: "cash", opening: 15000 },
    ],
    list
  );
}
