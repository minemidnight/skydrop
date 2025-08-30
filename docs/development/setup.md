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
- **1Password CLI**: (Recommended) For managing secrets.

## Quick Start

The fastest way to get started is by using our integrated CLI tool.

1.  **Install Dependencies:**
    From the monorepo root, install all project dependencies.

    ```fish
    pnpm install
    ```

2.  **Set Up Environment Variables:**
    SkyDrop uses 1Password for secure secret management. Generate your local `.env` file.

    ```fish
    pnpm env:generate dev
    ```

    This requires you to have a "SkyDrop-Development" vault in 1Password.

3.  **Run the Setup Command:**
    This command automates the entire setup process: cluster creation, SSL certificate generation, container image builds, and deployment.
    ```fish
    pnpm --filter @skydrop/cli run setup
    ```

## What `setup` Does

The `pnpm --filter @skydrop/cli run setup` command is a powerful script that orchestrates the following:

1.  **Prerequisite Checks**: Verifies that Docker, k3d, kubectl, and mkcert are installed.
2.  **Cluster Creation**: Spins up a k3d cluster named `skydrop` with an optimized configuration for local development.
3.  **SSL Certificates**: Generates locally-trusted SSL certificates using `mkcert` for all `*.local.skydrop.zone` domains and installs the root CA.
4.  **Hosts File Update**: Automatically updates your `/etc/hosts` file to map local domains to `127.0.0.1`. This may require sudo privileges.
5.  **Image Build**: Builds the Docker images for the `web` and `api` services and imports them into the k3d cluster.
6.  **Deployment**: Deploys all necessary Kubernetes manifests, including PostgreSQL, the API server, the web application, and Traefik for ingress.

## Local URLs

Once the setup is complete, your local environment will be accessible at:

- **Main App**: `https://app.local.skydrop.zone:47281`
- **API**: `https://api.local.skydrop.zone:47281`
- **Admin**: `https://admin.local.skydrop.zone:47281`
- **Traefik Dashboard**: `https://traefik.local.skydrop.zone:47281`
