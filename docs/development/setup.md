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
2.  **Create the Token Secret:** Save your service account token to a file named `1password-credentials.json`. Then, create the Kubernetes secret manifest:

    ```fish
    # Create the directory if it doesn't exist
    mkdir -p infrastructure/local/secrets

    # Create the secret manifest (this file is gitignored)
    echo "apiVersion: v1
    kind: Secret
    metadata:
      name: onepassword-connect-token
      namespace: skydrop
    type: Opaque
    stringData:
      token: (cat 1password-credentials.json)" > infrastructure/local/secrets/onepassword-token.yaml
    ```

    **IMPORTANT:** The `onepassword-token.yaml` file is gitignored and must not be committed.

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
