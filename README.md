# CarCentric™ Enterprise Vehicle Inspection & Forensics Platform

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![Architecture](https://img.shields.io/badge/Architecture-SSR%20%2F%20Serverless-orange?style=flat-square)]()
[![License](https://img.shields.io/badge/License-Proprietary-red?style=flat-square)]()

**CarCentric** is an end-to-end automotive inspection, pre-delivery inspection (PDI), and vehicle forensics platform. Engineered with modern enterprise standards, it bridges prospective car buyers, certified field inspectors, and administrative command staff through real-time telemetry, automated dispatching, and verifiable digital vehicle dossiers.

---

## 🏛️ Core Modules & Architecture

```
                                  ┌────────────────────────────────┐
                                  │   Next.js 14 (App Router)     │
                                  └───────────────┬────────────────┘
                                                  │
         ┌────────────────────────────────────────┼────────────────────────────────────────┐
         │                                        │                                        │
         ▼                                        ▼                                        ▼
┌──────────────────┐                    ┌──────────────────┐                    ┌──────────────────┐
│  Client Portal   │                    │ Field Technician │                    │  Admin Command   │
│  & Dossier View  │                    │    Workspace     │                    │     Center       │
├──────────────────┤                    ├──────────────────┤                    ├──────────────────┤
│ • PDI / Used Car │                    │ • OBD-II Fault   │                    │ • Telemetry KPIs │
│   Booking Flow   │                    │   DTC Scans      │                    │ • Geo Dispatch   │
│ • Live Timeline  │                    │ • Paint Thickness│                    │   Auto-Assign    │
│ • Interactive    │                    │   Micrometer Map │                    │ • Technician KYC │
│   Audit Dossier  │                    │ • Photographic   │                    │   & Verification │
│ • Online Pay /   │                    │   Audit Evidence │                    │ • Database Audit │
│   In-App Receipt │                    │ • Field Check-in │                    │   Logs & Metrics │
└────────┬─────────┘                    └────────┬─────────┘                    └────────┬─────────┘
         │                                       │                                       │
         └───────────────────────────────────────┼───────────────────────────────────────┘
                                                 │
                                                 ▼
                                ┌────────────────────────────────┐
                                │       Supabase Engine          │
                                │ • PostgreSQL & Auto Triggers   │
                                │ • Row-Level Security (RLS)     │
                                │ • Auth SSR Session Cookies     │
                                └────────────────────────────────┘
```

### 1. Customer Booking & Live Dossier (`/book`, `/dashboard`, `/dossier`)
* **Multi-Tier Inspection Packages:** Seamless booking for Lite, Pro, and Forensic Master tiers with automatic pricing calculation.
* **Verifiable Inspection Dossier:** Real-time health scores (0–100), algorithmic grade assignment (A to C), paint coating heatmaps, and evidence photo lightboxes.
* **Integrated In-App Payment:** Direct online settlement and cash-on-inspection status reconciliation.

### 2. Inspector Field Suite (`/inspector-portal`, `/field-workspace`)
* **On-Site GPS & Check-In:** Automatic geolocation and timestamp recording upon physical arrival at dealer or car site.
* **OBD-II Telemetry & DTC Codes:** Capture, log, and classify powertrain and chassis trouble codes.
* **Digital Paint Micrometer Tool:** Interactive multi-panel surface thickness sensor (bonnet, fenders, doors, roof) for accident and filler detection.
* **Aadhaar Identity Verification:** Built-in UIDAI Verhoeff Checksum Algorithm validation for technician fraud prevention.

### 3. Dispatch & Admin Command Center (`/admin`)
* **Automated Geographic Dispatch Engine:** Proximity-based matching between unassigned customer orders and active certified technicians in each city.
* **Live Operational Metrics:** Real-time order volume, technician capacity, completion velocity, and database health monitors.
* **Lifecycle Management:** Manual and automated inspector verification, order rerouting, and report publication overrides.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend & SSR** | Next.js 14 (App Router), React 18, TypeScript |
| **Styling & UI** | Tailwind CSS, Lucide Icons, Google Material Symbols |
| **Backend & APIs** | Next.js Server Components, Edge/Node Route Handlers |
| **Database & Auth** | Supabase (PostgreSQL 15), `@supabase/ssr` Cookie Session Management |
| **Identity & Safety**| Verhoeff Dihedral Checksum Validation, Role-Based Access Control |

---

## 📁 Repository Structure

```
CarCentric/
├── src/
│   ├── app/
│   │   ├── admin/             # Admin command center & analytics
│   │   ├── api/               # Server-side REST API endpoints
│   │   │   ├── admin/         # Administrative orders & user management
│   │   │   ├── inspector/     # Technician registration & dispatches
│   │   │   ├── orders/        # Order booking, arrival, & payments
│   │   │   └── report/        # Dossier queries & updates
│   │   ├── book/              # Customer inspection booking funnel
│   │   ├── dashboard/         # Customer order tracking dashboard
│   │   ├── dossier/           # Interactive certified vehicle report
│   │   ├── field-workspace/   # Mobile inspector audit interface
│   │   ├── inspector/         # Inspector onboarding & login
│   │   └── sample-report/     # Interactive public demo report
│   ├── components/            # Global reusable navigation & UI elements
│   ├── context/               # Application-wide authentication context
│   └── lib/
│       ├── aadhaar.ts         # UIDAI Verhoeff validation algorithm
│       ├── dispatch/          # Automated dispatch engine & logic
│       └── supabase/          # Client, server, middleware, & admin clients
├── supabase/
│   ├── schema.sql             # Relational schema, indexes & RLS policies
│   └── auto_assign_trigger.sql# Database functions for automatic dispatch
├── tailwind.config.js         # Custom theme & typography specifications
└── next.config.mjs            # Next.js runtime configurations
```

---

## ⚡ Getting Started

### Prerequisites
* **Node.js**: `v18.18.0` or later (tested on Node 20 / 22)
* **npm**: `v9.0.0` or later
* **Supabase Project**: Active Supabase instance with PostgreSQL

### 1. Installation

```bash
# Clone the repository
git clone https://github.com/nijint/CarCentric.git
cd CarCentric

# Install dependencies
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key> # Server-side only
```

### 3. Database Migration

Run the provided SQL scripts in your Supabase SQL Editor:
1. Execute `supabase/schema.sql` to initialize database tables and policies.
2. Execute `supabase/auto_assign_trigger.sql` to configure database-level triggers.

### 4. Running the Platform

```bash
# Start development server
npm run dev

# Run TypeScript validation
npx tsc --noEmit

# Production build
npm run build
npm run start
```

Default application port: `http://localhost:3000`

---

## 🔒 Security & Data Integrity

* **Zero Secret Exposure:** Administrative keys (`SUPABASE_SERVICE_ROLE_KEY`) are strictly confined to server-side environments and never bundled in client distributions.
* **Stateless Token Refresh:** Session integrity maintained through Next.js middleware and secure HTTP-only cookies.
* **Input Sanitization:** UIDAI Verhoeff algorithm ensures compliance and input integrity across inspector onboarding workflows.

---

## 📄 License
Copyright © 2026 CarCentric Inc. All rights reserved. Proprietary and confidential.
