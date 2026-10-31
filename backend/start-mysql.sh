#!/usr/bin/env bash
# Démarre la base MySQL du projet (port 3307). À relancer après chaque redémarrage de l'ordinateur.
cd "$(dirname "$0")/storage" || exit 1
if ss -ltn 2>/dev/null | grep -q ":3307 "; then echo "MySQL tourne déjà sur le port 3307."; exit 0; fi
BIN=/home/aizen/mysqld; [ -x "$BIN" ] || BIN="$PWD/mysqld_local"
nohup "$BIN" --no-defaults --datadir="$PWD/mysql_db" --port=3307 --bind-address=127.0.0.1 \
  --socket="$PWD/mysql.sock" --mysqlx=OFF --log-error="$PWD/mysql_running.log" \
  --pid-file="$PWD/mysql_db/mysqld.pid" >/dev/null 2>&1 &
for i in $(seq 1 40); do ss -ltn 2>/dev/null | grep -q ":3307 " && { echo "MySQL démarré sur le port 3307."; exit 0; }; sleep 1; done
echo "Échec du démarrage : voir storage/mysql_running.log"; exit 1
