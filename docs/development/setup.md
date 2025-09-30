# Local Development Setup

Getting SkyDrop running locally is a streamlined process designed for a superior developer experience. The entire environment runs within a local Kubernetes cluster managed by k3d.

## Prerequisites

Before you begin, ensure you have the following tools installed:

- **Node.js**: v22 or later (we recommend using `nvm`).
- **pnpm**: v10 or later (run `corepack enable` to activate).
- **Docker**: The container runtime for k3d.
- **k3d**: For running a lightweight local Kubernetes cluster.
- **kubectl**: The Kubernetes command-line tool.
- **mkcert**: For generating trusted local SSL certificates.
- **1Password CLI & Service Account**: (Required) For managing secrets.

## One-Time 1Password Setup

Our local environment uses the 1Password Operator to sync secrets, mirroring production. This requires a one-time setup.

1.  **Create a 1Password Service Account:** Follow the [1Password documentation](https://developer.1password.com/docs/service-accounts) to create a service account with read-only access to your `SkyDrop-Development` vault.
2.  **Create the Token Secret:** Save your service account token to a file named `1password-credentials.json`. Then, create the Kubernetes secret manifest (this file is gitignored and should never be committed):

    ```fish
    mkdir -p infrastructure/local/secrets
    echo "apiVersion: v1
    kind: Secret
    metadata:
      name: onepassword-token
      namespace: skydrop
    type: Opaque
    stringData:
      OP_SERVICE_ACCOUNT_TOKEN: (cat 1password-credentials.json)" > infrastructure/local/secrets/onepassword-token.yaml
    ```

3.  **Provision Local App Secrets in 1Password:** In the `SkyDrop-Development` vault, create an item named `skydrop-local-application-secrets` with fields for `DATABASE_URL`, `AUTH_SECRET`, and `ADMIN_PASSWORD`. The 1Password Operator will sync these values into the `skydrop-secrets` Kubernetes secret via the checked-in manifest at `infrastructure/local/secrets/local-secrets.yaml`.
4.  **Audit the Manifests:** Run `pnpm --filter @skydrop/cli secrets audit-manifests` from the repo root to confirm both local and production manifests are 1Password-backed.

## Quick Start

The fastest way to get started is by using our integrated CLI tool.

1.  **Install Dependencies:**
    From the monorepo root, install all project dependencies.

    ```fish
    pnpm install
    ```

2.  **Run the Setup Command:**
    This command automates the entire setup process: cluster creation, SSL certificate generation, container image builds, and deployment.
    ```fish
    pnpm --filter @skydrop/cli run setup
    ```

## Local URLs

Once the setup is complete, your local environment will be accessible at:

- **Main App**: `https://app.local.skydrop.zone:47281`
- **API**: `https://api.local.skydrop.zone:47281`
- **Traefik Dashboard**: `https://traefik.local.skydrop.zone:47281`

## Magic Link Email Configuration

Passwordless sign-in relies on Resend for email delivery. To test the complete
flow locally, provide the following environment variables to the API service:

- `APP_URL` – The public URL of the SkyDrop web application. Defaults to
  `https://app.local.skydrop.zone:47281`.
- `RESEND_API_KEY` – Your Resend API key. Required for sending emails.
- `EMAIL_FROM` – The verified sender address configured in Resend.
- `MAGIC_LINK_RATE_LIMIT_MAX` *(optional)* – Maximum requests allowed per
  window. Defaults to `5`.
- `MAGIC_LINK_RATE_LIMIT_WINDOW_MINUTES` *(optional)* – Rate limit window size
  in minutes. Defaults to `15`.

When the API runs without a Resend configuration, magic link URLs are logged to
the console in non-production environments so development can continue without
triggering real emails.

## Dropzone Submission Pipeline Configuration

The public dropzone submission form now enforces stricter validation, captures
submitter metadata, and sends transactional notifications. Configure these
environment variables on the API service to tune the workflow locally:

- `SUBMISSION_RATE_LIMIT_MAX` *(optional)* – Maximum submissions allowed per
  rate-limit window for a given email, IP address, or authenticated user.
  Defaults to `3`.
- `SUBMISSION_RATE_LIMIT_WINDOW_MINUTES` *(optional)* – Rate-limit window
  duration in minutes. Defaults to `60`.
- `SUBMISSION_ADMIN_RECIPIENTS` *(optional)* – Comma-separated list of email
  addresses that receive new submission alerts. When omitted, alerts are
  skipped but submission receipts are still logged in non-production
  environments if Resend is not configured.

## USPA Dropzone Importer

SkyDrop’s canonical dropzone catalog is sourced from the processed USPA
dataset committed to `raw-data/uspa.org`. Running the Prisma seed command now
invokes a typed importer that:

1. Resolves the latest processed dataset snapshot
2. Clears dropzone-dependent tables (listings, saved dropzones, reviews,
   weather analytics)
3. Inserts the normalized records in deterministic batches with stable USPA
   identifiers
4. Logs summary statistics for quick sanity checks

```bash
pnpm --filter @skydrop/db db:seed
```

### Snapshot selection

- By default, the importer reads
  `raw-data/uspa.org/dzlocator/aug-13-2025/processed-dropzones.json`.
- Override the path entirely with `USPA_PROCESSED_DATA_PATH=/abs/path/to/file`.
- Alternatively, set `USPA_DATASET_SNAPSHOT=aug-13-2025` (or a future folder
  name) to swap snapshots without changing the repo checkout.

### Automated refreshes

- The `@skydrop/cli setup` and `reset --data` flows automatically run `prisma
  db seed`, so every fresh local or staging cluster pulls in the newest USPA
  dropzones.
- When new upstream data is scraped, run `tsx index.ts all` from
  `raw-data/uspa.org/scripts/` to regenerate the processed JSON and then rerun
  `pnpm --filter @skydrop/db db:seed`.
- Staging refresh pipelines execute the same seeding command after migrations,
  keeping environments in sync with the repository snapshot.
