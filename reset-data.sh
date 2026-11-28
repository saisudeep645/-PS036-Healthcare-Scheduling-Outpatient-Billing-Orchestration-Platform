#!/usr/bin/env bash
# Deletes ALL MediCare data and recreates empty databases. Stop all services first.
read -r -p "This DELETES ALL DATA. Type YES to continue: " ok
[ "$ok" = "YES" ] || exit 1
psql -U postgres -h localhost -f database/reset-databases.sql
echo "Done. Start the services again; the Super Admin account is recreated automatically."
