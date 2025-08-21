# SkydivingApp Web Application

A Next.js web application for discovering and booking skydiving experiences worldwide.

## Features

- 🗺️ Interactive map with dropzone locations
- 🔍 Advanced search and filtering
- 💰 Price comparison across different jump types
- ⭐ Reviews and ratings system
- 📱 Mobile-responsive design
- 🎨 Modern UI with Tailwind CSS

## Quick Start

```bash
# Install dependencies
pnpm install

# Start development server (http://localhost:47200)
pnpm run dev

# Build for production
pnpm run build

# Start production server
pnpm run start
```

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS 4.1
- **Authentication**: NextAuth.js v5 (beta)
- **Database**: Prisma with PostgreSQL
- **Maps**: React Leaflet
- **UI Components**: Custom components built with Radix UI patterns
- **Language**: TypeScript
- **Package Manager**: pnpm

## Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   ├── api/            # API routes
│   ├── dropzone/       # Dropzone detail pages
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Home page
├── components/         # React components
│   ├── ui/            # Reusable UI components
│   ├── DropzoneCard.tsx
│   ├── DropzoneList.tsx
│   ├── DropzoneMap.tsx
│   ├── Map.tsx
│   └── SearchFilters.tsx
├── lib/               # Utility functions
│   └── utils.ts
├── styles/            # Global styles
│   └── globals.css
└── types/             # TypeScript type definitions
    └── index.ts
```

## Environment Variables

Copy `.env.example` to `.env.local` and update the values:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/skydiving_app"

# NextAuth.js
AUTH_URL="https://app.local.skydrop.zone"
```
