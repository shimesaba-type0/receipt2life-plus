-- 口座(支払方法)に、残高を足す。残高を持つのは、AI(MCP)で登録した口座だけ(任意)
-- balance: 登録した残高(円)。balance_as_of: その残高の日付(その日の終わりの残高。その日までの支出は反映済み)
-- 追加のみ。既存の行は NULL のまま
ALTER TABLE accounts ADD COLUMN balance INTEGER;
ALTER TABLE accounts ADD COLUMN balance_as_of TEXT CHECK (balance_as_of IS NULL OR balance_as_of GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');
