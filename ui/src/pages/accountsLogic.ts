// 支払方法(口座)の管理の純粋な部分(DOMに触れない。テストする)
// 上限と規則はサーバー(src/core/accounts.ts)と同じ。名前の検査はカテゴリ画面と共通
import type { AccountView } from "../../../src/api/contract";
import { formatYen } from "../format";
import { MAX_CATEGORY_NAME, validateName, type NameCheck } from "./categoriesLogic";

export const MAX_ACCOUNT_NAME = MAX_CATEGORY_NAME;

const duplicateMessage = (name: string) => `「${name}」という支払方法は既にあります`;

// 口座の追加。名前は全体で一意
export function checkNewAccount(accounts: AccountView[], raw: string): NameCheck {
  const v = validateName(raw, "名前", MAX_ACCOUNT_NAME);
  if (!v.ok) return v;
  return accounts.some((a) => a.name === v.value) ? { ok: false, error: duplicateMessage(v.value) } : v;
}

// 名前の変更。今と同じ名前は「変更がありません」
export function checkAccountRename(accounts: AccountView[], current: string, raw: string): NameCheck {
  const v = validateName(raw, "名前", MAX_ACCOUNT_NAME);
  if (!v.ok) return v;
  if (v.value === current) return { ok: false, error: "変更がありません" };
  return accounts.some((a) => a.name === v.value) ? { ok: false, error: duplicateMessage(v.value) } : v;
}

// 削除したときの付け替え先の候補(自分を除く)
export const accountMoveTargets = (accounts: AccountView[], excluding: string): AccountView[] => accounts.filter((a) => a.name !== excluding);

// 削除の付け替え先の初期値。候補が無ければ空
export const defaultAccountMoveTarget = (accounts: AccountView[], name: string): string => accountMoveTargets(accounts, name)[0]?.name ?? "";

// 使っている支出があるのに、付け替え先が無い(= 先に別の口座を追加する必要がある)
export const needsOtherAccount = (accounts: AccountView[], name: string): boolean => {
  const usage = accounts.find((a) => a.name === name)?.usage ?? 0;
  return usage > 0 && accountMoveTargets(accounts, name).length === 0;
};

// 残高の表示(AI で残高を登録した口座だけ。なければ null)
export function balanceLabel(a: Pick<AccountView, "balance">): string | null {
  return a.balance ? `残高 ${formatYen(a.balance.current)}` : null;
}

// 残高の計算のもと(例「2026-12-01 の残高 ¥3,000 から、その後の支出 ¥500(2件)を引いた額」)。登録した日以降に支出がなければ、日付だけ
export function balanceNote(a: Pick<AccountView, "balance">): string | null {
  const b = a.balance;
  if (!b) return null;
  const base = `${b.as_of} の残高 ${formatYen(b.amount)}`;
  return b.spent_since_count > 0 ? `${base} から、その後の支出 ${formatYen(b.spent_since)}(${b.spent_since_count}件)を引いた額` : `${base}(その後の支出はありません)`;
}
