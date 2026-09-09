# CarCentric™ Vehicle Forensics & Inspection Platform

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![Compliance](https://img.shields.io/badge/UIDAI-Verhoeff%20Checksum-green?style=flat-square)]()
[![Status](https://img.shields.io/badge/Deployment-Production%20Ready-emerald?style=flat-square)]()

**CarCentric** is an on-demand vehicle forensic platform engineered to book certified inspectors, auto-assign local technicians directly to dealerships and seller lots, and expose hidden damages, structural compromises, and mechanical defects before you buy any **pre-owned car**. By replacing guesswork with real-time OBD-II diagnostics, electronic paint micrometer mapping, and tamper-resistant digital vehicle dossiers, CarCentric protects pre-owned car buyers against undisclosed flood, accident, and odometer fraud.

---

## 🏛️ System Architecture & Workflow

```
                                  ┌────────────────────────────────┐
                                  │   Next.js 14 App Router (SSR)  │
                                  └───────────────┬────────────────┘
                                                  │
         ┌────────────────────────────────────────┼────────────────────────────────────────┐
         │                                        │                                        │
         ▼                                        ▼                                        ▼
┌──────────────────┐                    ┌──────────────────┐                    ┌──────────────────┐
│  Client Portal   │                    │ Field Technician │                    │  Admin Command   │
│  & Dossier View  │                    │    Workspace     │                    │     Center       │
├──────────────────┤                    ├──────────────────┤                    ├──────────────────┤
│ • PDI / Forensic │                    │ • OBD-II DTC     │                    │ • Real-Time KPIs │
│   Booking Engine │                    │   Fault Logging  │                    │ • Proximity Auto-│
│ • Real-Time Order│                    │ • Multi-Panel    │                    │   Dispatch Engine│
│   Tracking & SMS │                    │   Micrometer Map │                    │ • Technician KYC │
│ • Certified Audit│                    │ • Tagged Visual  │                    │   & Verification │
│   Health Scores  │                    │   Evidence Vault │                    │ • Order Override │
│ • Instant Pay /  │                    │ • GPS On-Site    │                    │   & Audit Trails │
│   In-App Receipt │                    │   Check-In Sync  │                    │                  │
└────────┬─────────┘                    └────────┬─────────┘                    └────────┬─────────┘
         │                                       │                                       │
         └───────────────────────────────────────┼───────────────────────────────────────┘
                                                 │
                                                 ▼
                                ┌────────────────────────────────┐
                                │      Supabase Cloud Engine     │
                                │ • PostgreSQL Relational Schema │
                                │ • Row-Level Security (RLS)     │
                                │ • Secure SSR Session Cookies   │
                                └────────────────────────────────┘
```

---

## 🔄 How It Works (End-to-End Pipeline)

CarCentric connects car buyers, certified diagnostic technicians, and central dispatch in a seamless 5-stage verification workflow:

```
[ Buyer Books Audit ] ──► [ Proximity Auto-Dispatch ] ──► [ GPS On-Site Arrival ] ──► [ 210-Point Live Audit ] ──► [ Forensic Dossier Unlocked ]
        │                               │                              │                           │                              │
  Vehicle & Location            Matches Nearest Active          GPS Timestamp & Pin       OBD-II Scan, Paint Depth,       Health Score, Risk Rating,
     Coordinates                     Specialist                   Logged via Mobile         Photographic Evidence          & Fair-Market Valuation
```

### 1. 📅 Order Placement & Location Pinning (Buyer)
* The buyer specifies the pre-owned vehicle details (Make, Model, Year, Fuel/Transmission) and the exact inspection location (dealership, private seller residence, or commercial lot).
* Selects the preferred audit window (Today / Scheduled) and inspection tier (Standard Pre-Purchase Inspection or Comprehensive Pre-Delivery Inspection).
* The booking engine records the order with initial status `BOOKED`.

### 2. ⚡ Proximity-Based Auto-Assignment (Central Engine)
* The platform's dispatch engine instantly queries active, certified technicians filtered by city sector and GPS service radius.
* Evaluates technician availability, active workload, and qualification level to automatically assign the optimal lead inspector.
* Dispatches instantaneous notifications with seller coordinates, vehicle target info, and scheduled inspection window.

### 3. 📍 Geolocation Check-In & Arrival (Field Inspector)
* The assigned specialist travels to the seller or dealership premises.
* Upon arrival, the inspector taps **"I Have Reached the Location"** on the mobile Field Workspace.
* The system captures live GPS coordinates and verifies geographical proximity to the booked address, advancing the order status to `IN_PROGRESS` and updating the buyer's live tracker.

### 4. 🔍 210-Point Forensic Physical Audit (Field Workspace)
The technician interrogates the vehicle across four rigorous diagnostic domains:
* **Digital Paint Micrometer Mapping:** Measures coating depth across all body panels (bonnet, pillars, aprons, doors, quarter panels) in microns ($\mu\text{m}$) to detect hidden body filler, repainted surfaces, or structural cut-and-weld accident repairs.
* **OBD-II Diagnostic Interrogation:** Connects directly to the vehicle ECU to scan all electronic modules (Engine, Transmission, ABS/ESP, Airbag/SRS) for active faults, pending DTC codes, and mileage tampering.
* **Underbody & Mechanical Stress Test:** Physical hoist/jack inspection of suspension bushings, steering rack play, transmission fluid condition, and underbody corrosion.
* **Photographic Evidence Vault:** Real-time upload of high-resolution images tagged to specific defect categories and severity levels.

### 5. 📊 Forensic Dossier & Negotiation Advisory (Buyer)
* Once the audit is finalized, the buyer unlocks the complete dossier via instant online payment (UPI, Credit/Debit card) or verified cash settlement.
* The interactive dossier reveals:
  * **Unified Health Score (0–100):** Algorithmic overall grade factoring structural integrity, mechanical wear, and electrical health.
  * **Paint Depth Heatmap:** Visual 3D/panel view showing factory vs. repainted vs. accidental panels.
  * **ECU Fault Code Disclosures:** Layman-friendly explanations of all detected engine and sensor faults.
  * **Negotiation Leverage Calculator:** Estimated immediate repair costs and recommended price counter-offers based on discovered flaws.

---

## 🚀 Core Platform Capabilities

### 1. Certified Vehicle Dossier & Risk Engine
* **Algorithmic Vehicle Health Scoring:** Dynamically computes unified 0–100 condition ratings and vehicle quality tiers (Grade A to C) across 210 forensic inspection checkpoints.
* **Coating Thickness Micrometer Heatmap:** Visual inspection mapping across critical body panels (bonnet, aprons, doors, pillars, roof) with tolerance thresholds to detect repainting, panel replacements, and structural filler repairs.
* **OBD-II Fault Log Engine:** Captures, categorizes, and explains Diagnostic Trouble Codes (DTC) across engine, transmission, ABS, and SRS airbag systems.
* **Evidence Lightbox:** High-resolution photographic evidence vault categorized by mechanical, interior, chassis, and cosmetic domains.

### 2. Inspector Field Operations Suite
* **On-Site Geolocation Check-In:** Automatic GPS coordinates and timestamp logging upon arrival at dealership or private seller locations.
* **UIDAI Aadhaar Verification:** Built-in implementation of the official Verhoeff Dihedral Group ($D_5$) algorithm ensuring strict KYC checksum validation for on-field inspectors.
* **Offline-Resilient Workspace:** Mobile-optimized interface enabling field specialists to execute live audits, enter sensor readouts, and document cosmetic imperfections seamlessly.
* **Direct Settlement:** Supports dual-mode payment reconciliation (instant online payment release and verified cash-on-inspection receipts).

### 3. Automated Dispatch & Admin Command Center
* **Proximity-Based Auto-Assignment:** Intelligent matching engine that pairs pending inspection bookings with the nearest qualified, active field technicians by city and service radius.
* **Operations Telemetry:** Real-time throughput metrics, order status timelines (`BOOKED` ➔ `IN_PROGRESS` ➔ `COMPLETED`), and active workforce telemetry.
* **Technician Lifecycle Governance:** Multi-stage inspector vetting, credential verification, profile activations, and administrative dispatches.

---

## 🛠️ Technology Stack

| Layer | Technologies & Purpose |
|---|---|
| **Core Architecture** | Next.js 14 (App Router), React 18, TypeScript 5.6 |
| **Styling & Theme** | Tailwind CSS, Lucide React, Google Material Symbols |
| **Backend & APIs** | Server Components, Edge/Node Route Handlers, REST API |
| **Database & Auth** | Supabase (PostgreSQL 15), `@supabase/ssr` Cookie Session Management |
| **Algorithms & Forensics** | Verhoeff Checksum Engine (UIDAI Spec), Multi-Point Micrometer Deviation Analysis |
| **Security & Privacy** | Row Level Security (RLS), Server-Side Service Role Key Isolation |

---

## 🔒 Enterprise Security & Compliance

* **Zero-Trust Key Management:** High-privilege administrative credentials (`SUPABASE_SERVICE_ROLE_KEY`) are isolated strictly to backend server contexts and never leaked to browser client bundles.
* **Session Integrity:** Authentication state is synchronized via Next.js SSR middleware with HTTP-only, secure cookies to prevent cross-site scripting (XSS) attack vectors.
* **Forensic Auditability:** All inspection status changes, technician assignments, arrival timestamps, and payment transactions maintain immutable audit timestamps.
