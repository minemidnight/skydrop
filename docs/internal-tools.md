### Local dev domain (auto-hosts)

To add a friendly local domain that points to 127.0.0.1, run (fish):

```fish
set -l HOST_ENTRY "13132.sky.local"
echo "Adding $HOST_ENTRY to /etc/hosts (requires sudo)"
echo "127.0.0.1 $HOST_ENTRY" | sudo tee -a /etc/hosts
```

Then access the app at: `http://13132.sky.local:13132`

Alternatively, use a wildcard DNS like `sslip.io` or `nip.io` without editing hosts, e.g.
`http://127.0.0.1.sslip.io:13132`.

## Internal Tools

- Admin dashboard (Next.js route group `/admin`) to CRUD dropzones, review submissions
- CSV import for bulk updates; currency normalization job
- Data QA queue: detect stale pricing (>180 days)
- API keys for partners (rate limited)
