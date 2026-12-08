#!/bin/sh
set -eu

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set=app_user="$APP_DB_USER" \
  --set=app_password="$APP_DB_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'app_user', :'app_password')
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', 'n8n', current_user)
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'n8n')
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', 'giro_app', :'app_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'giro_app')
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', 'giro_app_shadow', :'app_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'giro_app_shadow')
\gexec
SQL

psql --username "$POSTGRES_USER" --dbname "giro_app" \
  --command='CREATE EXTENSION IF NOT EXISTS vector;'

psql --username "$POSTGRES_USER" --dbname "giro_app_shadow" \
  --command='CREATE EXTENSION IF NOT EXISTS vector;'
