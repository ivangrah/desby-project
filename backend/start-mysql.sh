#!/usr/bin/env bash
# Démarre la base MySQL du projet (port 3307). À relancer après chaque redémarrage de l'ordinateur.
cd "$(dirname "$0")/storage" || exit 1

if ss -ltn 2>/dev/null | grep -q ":3307 "; then
  echo "MySQL tourne déjà sur le port 3307."
  exit 0
fi

# Un ancien process (ou un démarrage précédent) peut encore tenir les fichiers InnoDB.
# On attend qu'il libère le port avant de relancer un nouveau serveur.
if [ -f "$PWD/mysql_db/mysqld.pid" ]; then
  OLD_PID=$(cat "$PWD/mysql_db/mysqld.pid" 2>/dev/null)
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Un serveur MySQL (PID $OLD_PID) est déjà en cours de démarrage, attente…"
  fi
fi

BIN=/home/aizen/mysqld; [ -x "$BIN" ] || BIN="$PWD/mysqld_local"
setsid nohup "$BIN" --no-defaults --datadir="$PWD/mysql_db" --port=3307 --bind-address=127.0.0.1 \
  --socket="$PWD/mysql.sock" --mysqlx=OFF --log-error="$PWD/mysql_running.log" \
  --pid-file="$PWD/mysql_db/mysqld.pid" >/dev/null 2>&1 &
MYSQLD_WRAPPER_PID=$!

# La récupération de crash InnoDB peut prendre 1 à 2 minutes après un arrêt brutal.
# On attend jusqu'à 150 s, en abandonnant immédiatement si le process meurt.
MAX_WAIT=150
for i in $(seq 1 "$MAX_WAIT"); do
  if ss -ltn 2>/dev/null | grep -q ":3307 "; then
    echo "MySQL démarré sur le port 3307."
    exit 0
  fi
  # Si le process lancé n'existe plus, inutile d'attendre.
  NEW_PID=$(cat "$PWD/mysql_db/mysqld.pid" 2>/dev/null)
  if [ -n "$NEW_PID" ] && ! kill -0 "$NEW_PID" 2>/dev/null; then
    echo "Échec du démarrage : le process MySQL s'est arrêté. Voir storage/mysql_running.log"
    exit 1
  fi
  if [ $((i % 10)) -eq 0 ]; then
    echo "Attente du démarrage de MySQL… (${i}s)"
  fi
  sleep 1
done

echo "Échec du démarrage après ${MAX_WAIT}s : voir storage/mysql_running.log"
exit 1
