-- prisma/sql/init.sql
-- PostgreSQL 用・冪等な DB 初期化スクリプト（postgres ユーザーで実行する）
--
-- パスワードはファイルに書かず、psql の変数で渡す:
--   sudo -u postgres psql -v db_password='<パスワード>' -f prisma/sql/init.sql
--
-- ※ CREATE DATABASE は DO ブロック（トランザクション内）では実行できないため、
--   条件付きの SQL を組み立てて \gexec で実行している。

\set ON_ERROR_STOP on

\if :{?db_password}
\else
  \echo 'ERROR: -v db_password=... を指定してください'
  \quit
\endif

-- ユーザー作成（存在しなければ）
SELECT format('CREATE ROLE fuki LOGIN PASSWORD %L', :'db_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fuki')
\gexec

-- prisma migrate dev がシャドウ DB を作るために必要
ALTER ROLE fuki CREATEDB;

-- DB 作成（存在しなければ）
SELECT 'CREATE DATABASE my_profile_db OWNER fuki'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'my_profile_db')
\gexec

-- 権限付与（何度実行しても OK）
GRANT ALL PRIVILEGES ON DATABASE my_profile_db TO fuki;
