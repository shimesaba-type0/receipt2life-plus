import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { addAccount, addAccountSchema, deleteAccount, deleteAccountFieldsSchema, listAccounts, setAccountBalance, setAccountBalanceSchema, updateAccount, updateAccountFieldsSchema } from "../../core/accounts";
import { toResult } from "../result";

// 口座(支払方法)の管理ツール: add_account / update_account / delete_account/ list_accounts(残高つきの一覧)/ set_account_balance(残高の登録)
export function registerAccountTools(server: McpServer, db: D1Database): void {
  server.registerTool(
    "add_account",
    {
      title: "口座(支払方法)を追加する",
      description: [
        "口座(支払方法。現金・カード・Suica など)を1つ追加する。追加したあとは、add_transactions の account にその名前を使える。",
        "使いどころ: 登録したい支出の支払方法が、既存の口座に無いとき(メモに書いて済ませず、ここで口座にする)。add_transactions は未知の口座名をエラーにする(自動では増えない)ので、先にこのツールで作る。",
        "必ず利用者に確認してから追加する。まず list_categories で既存の口座(accounts)を確かめ、表記ゆれ(「現金」と「げんきん」、「カード」と「クレジットカード」など)で似た口座を増やさない。既存のもので足りるなら新しく作らない。",
        "name は口座の名前(30文字まで)で、全体で一意。同じ名前が既にあるとエラー。前後の空白は取り除く。",
      ].join("\n"),
      inputSchema: addAccountSchema.shape,
    },
    async (args) => toResult(await addAccount(db, args)),
  );

  server.registerTool(
    "list_accounts",
    {
      title: "口座(支払方法)を残高つきで一覧する",
      description: [
        "口座(支払方法)を追加順に返す。各要素は name、usage(その口座を使っている支出の件数)、balance。",
        "balance は、set_account_balance で残高を登録した口座だけに付く(登録していなければ null)。amount=登録した残高、as_of=その日付(その日までの支出は反映済み)、current=今の残高(登録した残高から、as_of より後の日付の支出を引いた額)、spent_since / spent_since_count=その合計と件数。",
        "使いどころ: 「Suica の残高は?」と聞かれたとき。残高の金額は current を答え、いつの残高から計算したか(as_of)も添える。残高を登録していない口座は、「残高は登録されていない」と伝える(支出の合計から推測しない)。",
      ].join("\n"),
      inputSchema: {},
    },
    async () => toResult(await listAccounts(db)),
  );

  server.registerTool(
    "set_account_balance",
    {
      title: "口座(支払方法)の残高を登録する",
      description: [
        "口座の残高を登録する。残高を持つのは、チャージして使う口座(Suica、プリペイドカードなど)の、利用者が指定したものだけ。アプリは入金を記録しないので、利用者が教えた残高を基準にして、あとの支出を引いて今の残高を出す。",
        "name は口座名(list_accounts で確かめる)、balance は as_of の日の終わりの残高(円。整数)、as_of は残高の日付(YYYY-MM-DD。省略すると今日。未来は不可)。as_of までの支出は、残高にもう反映されているものとして数える(as_of より後の日付の支出だけを引く)。支出をあとから、日付を前後させて登録しても、日付で数えるので正しく計算される。",
        "チャージ(入金)をしたときや、残高がずれたときは、実際の残高を利用者に聞いて、もう一度このツールで登録し直す(上書き)。balance を null にすると、その口座の残高の登録をやめる。",
        "利用者が頼んだ口座だけに使う。残高の金額を推測して登録しない。利用者に残高と日付を確認してから登録する。",
      ].join("\n"),
      inputSchema: setAccountBalanceSchema.shape,
    },
    async (args) => toResult(await setAccountBalance(db, args)),
  );

  server.registerTool(
    "update_account",
    {
      title: "口座(支払方法)の名前を変える",
      description: [
        "既存の口座の名前を変える。誤字の修正や、表記の統一に使う。",
        "name は今の名前(list_categories の accounts で確かめる)、new_name は新しい名前(30文字まで、他の口座と重複不可)。今と同じ名前、存在しない name はエラー。変更する前に、利用者に確認する。",
        "その口座を使っている支出は、そのまま新しい名前で表示される(支出の付け替えは不要)。",
        "支出を別の口座へ移したいときは update_transaction の account を使うか、delete_account の move_to を使う。",
      ].join("\n"),
      inputSchema: updateAccountFieldsSchema.shape,
    },
    async (args) => toResult(await updateAccount(db, args)),
  );

  server.registerTool(
    "delete_account",
    {
      title: "口座(支払方法)を削除する",
      description: [
        "口座を1つ削除する。削除は取り消せない。必ず利用者に確認してから使う。先に list_transactions などで、その口座を使っている支出があるか確かめる。",
        "使っている支出がなければ、name だけで削除できる。",
        "使っている支出があるときは、move_to に移し先の口座名を指定する必要がある(指定しないとエラーになり、件数が返る)。move_to を付けると、支出の口座を移し先に付け替えてから削除する。支出そのものは消えない。",
        "存在しない name や move_to はエラー。似た口座を統合したいときは、統合先を move_to にして、いらない方を削除する。",
      ].join("\n"),
      inputSchema: deleteAccountFieldsSchema.shape,
    },
    async (args) => toResult(await deleteAccount(db, args)),
  );
}
