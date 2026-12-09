#!/usr/bin/env bash
set -euo pipefail

# Alinha o fuso horário do sistema/cron com TZ (ex.: America/Sao_Paulo)
if [ -n "${TZ:-}" ] && [ -f "/usr/share/zoneinfo/${TZ}" ]; then
    ln -snf "/usr/share/zoneinfo/${TZ}" /etc/localtime
    echo "${TZ}" > /etc/timezone
fi

# Persiste as variáveis de ambiente do container de forma segura para o cron
: > /app/cron.env
for var in PATH DB_URL DB_USER DB_PASSWORD EMAIL PASSWORD TZ AWS_EC2_METADATA_DISABLED; do
    if [ -n "${!var+x}" ]; then
        declare -p "$var" >> /app/cron.env
    fi
done
chmod 600 /app/cron.env

# Configura o crontab interno (padrão: a cada 15 minutos)
SCHEDULE="${CRON_SCHEDULE:-*/15 * * * *}"
cat <<EOF > /etc/cron.d/panorama-cronjob
SHELL=/bin/bash
${SCHEDULE} root /app/run-cronjob.sh >> /proc/1/fd/1 2>> /proc/1/fd/2
EOF
chmod 0644 /etc/cron.d/panorama-cronjob

echo "[INFO] Container cronjob ativo. Agendamento configurado: ${SCHEDULE} (TZ=${TZ:-UTC})"

exec cron -f
