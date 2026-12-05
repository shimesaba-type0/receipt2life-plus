import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { setAccountBalance } from "../../src/core/accounts";
import { NOW, testEnv } from "../helpers";

const local = { DB: testEnv().DB, AUTH_BYPASS: "1" };
const app = createApp();
const post = (body: string) => app.request("http://localhost/import", { method: "POST", body }, local);
const exportLines = async () => (await (await app.request("http://localhost/export", {}, local)).text()).trimEnd().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);

describe("口座の残高のバックアップ", () => {
  it("残高を登録した口座だけ書き出し、読み込める。すでに残高がある口座はスキップする。口座が無ければ作る", async () => {
    await setAccountBalance(testEnv().DB, { name: "Suica", balance: 2500, as_of: "2026-10-01" }, { now: NOW });
    const exported = (await exportLines()).filter((r) => r.type === "account");
    expect(exported).toEqual([{ type: "account", id: "Suica", name: "Suica", balance: 2500, balance_as_of: "2026-10-01" }]);

    const lines = [
      JSON.stringify({ type: "account", name: "Suica", balance: 1, balance_as_of: "2026-10-02" }),
      JSON.stringify({ type: "account", name: "ダミー電子マネー", balance: 700, balance_as_of: "2026-10-03" }),
      JSON.stringify({ type: "account", name: "現金", balance: 1.5, balance_as_of: "2026-10-03" }),
      JSON.stringify({ type: "account", name: "カード", balance: 10, balance_as_of: "2026-13-40" }),
    ].join("\n");
    const res = (await (await post(lines)).json()) as { summary: { ok: number; skipped: number; errors: number } };
    expect(res.summary).toMatchObject({ ok: 1, skipped: 1, errors: 2 });
    const after = (await exportLines()).filter((r) => r.type === "account").map((r) => r.name);
    expect(after).toEqual(["Suica", "ダミー電子マネー"]);
  });
});
