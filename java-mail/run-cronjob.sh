#!/usr/bin/env bash
set -euo pipefail

if [ -f /app/cron.env ]; then
    # shellcheck disable=SC1091
    source /app/cron.env
fi

exec flock -n /tmp/cronjob.lock java -jar /app/app.jar
