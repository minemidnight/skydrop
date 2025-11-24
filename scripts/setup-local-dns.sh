#!/bin/bash
set -e

# Add local.skydrop.zone entries to /etc/hosts
HOSTS_ENTRIES="
127.0.0.1 app.local.skydrop.zone
127.0.0.1 admin.local.skydrop.zone
127.0.0.1 api.local.skydrop.zone
127.0.0.1 traefik.local.skydrop.zone
"

echo "Adding local.skydrop.zone entries to /etc/hosts..."
echo "This requires sudo access."

# Check if entries already exist
if grep -q "local.skydrop.zone" /etc/hosts; then
  echo "Entries already exist in /etc/hosts. Removing old entries..."
  sudo sed -i '' '/local.skydrop.zone/d' /etc/hosts
fi

# Add new entries
echo "$HOSTS_ENTRIES" | sudo tee -a /etc/hosts > /dev/null

echo "✅ Successfully added local.skydrop.zone entries to /etc/hosts"
echo ""
echo "You can now access:"
echo "  - Web: https://app.local.skydrop.zone:47281"
echo "  - Admin: https://admin.local.skydrop.zone:47281"
echo "  - API: https://api.local.skydrop.zone:47281"
echo "  - Traefik: https://traefik.local.skydrop.zone:47281"
