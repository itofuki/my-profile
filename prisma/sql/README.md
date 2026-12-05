# DB セットアップ（ローカルの PostgreSQL を使う場合）

Docker を使う場合はルートの README を参照してください。

## 1. ユーザーと DB を作成

パスワードはファイルに書かず、コマンドで渡します（何度実行しても OK）。

```bash
sudo -u postgres psql -v db_password='<パスワード>' -f prisma/sql/init.sql
```

`.env` の `DATABASE_URL` にも同じパスワードを設定してください。

## 2. マイグレーションを適用

```bash
npm run db:migrate
```

## psql で接続して確認

```bash
psql -h localhost -p 5432 -U fuki -d my_profile_db
```
