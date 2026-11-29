#!/bin/sh
set -e

mkdir -p /app/public/uploads /app/data
chown -R nextjs:nodejs /app/public/uploads /app/data

exec gosu nextjs:nodejs node server.js
