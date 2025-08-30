# Architecture Overview

SkyDrop is a modern, cloud-native application designed for performance, scalability, and a superior developer experience. Our architecture is built on a set of core principles that guide our technical decisions.

## Core Principles

- **Zero Trust Security:** No implicit trust; all access is authenticated and authorized.
- **Cloud-Agnostic Design:** The system is portable across cloud providers.
- **Superior Developer Experience:** Tooling and workflows are seamless and efficient.
- **Cost-Effectiveness & Performance:** The architecture is lean and optimized for speed.
- **Scalability & Maintainability:** Built for the future, ensuring the system can grow without major refactoring.

## Technology Stack

| Layer          | Technology                                  | Rationale                                            |
| -------------- | ------------------------------------------- | ---------------------------------------------------- |
| **Frontend**   | React 19, React Router v7, Vite, TypeScript | Performance, modern features, excellent DX.          |
| **UI/Styling** | Tailwind CSS v4, Radix UI, React Leaflet    | Utility-first styling, accessible components, maps.  |
| **Backend**    | Hono, Prisma ORM, Zod, PostgreSQL           | High-performance, edge-ready, type-safe data access. |
| **Infra**      | Kubernetes (k3d/k3s), Docker, Traefik       | Reproducible environments, cloud-agnostic, ingress.  |
| **Tooling**    | Turborepo, pnpm, Vitest, Playwright, ESLint | Monorepo management, high-quality code, testing.     |

## System Diagram

```mermaid
graph TD
    subgraph "User's Browser"
        A[React 19 App]
    end

    subgraph "Kubernetes Cluster"
        B[Traefik Ingress] --> C{Hono API Service};
        B --> D[React App Service];
        C --> E[PostgreSQL Database];
    end

    A -- HTTPS --> B;

    style A fill:#22c55e,stroke:#166534,stroke-width:2px
    style E fill:#f97316,stroke:#9a3412,stroke-width:2px
```
