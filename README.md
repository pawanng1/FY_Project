# AreaVoice (NagarSeva) - Civic Complaint Reporting & Municipal Tracking System

> **Final Year Project (FYP) Submission**  
> **Course / Degree:** Bachelor of Technology / Computer Science & Engineering  
> **Repository:** [https://github.com/pawanng1/FY_Project](https://github.com/pawanng1/FY_Project)

---

## 📌 Executive Summary & Abstract
Municipal corporations and civic bodies frequently face delays in addressing civic grievances (such as waste accumulation, water leakage, road damage, and streetlight outages) due to fragmented communication channels. **AreaVoice (NagarSeva)** is an end-to-end mobile and web-enabled civic management platform designed to bridge the gap between citizens, field municipal workers, and municipal administrators.

The system empowers citizens to report geo-tagged civic grievances with real-time photographs, categorisation, and precise GPS coordinates. Municipal administrators assign and track complaints, while field workers update task statuses with resolution proofs directly from the field.

---

## 🚀 Key Features

### 👤 Citizen Module
- **Intuitive Grievance Registration**: File complaints with title, description, category, and priority.
- **Geo-Location Tagging**: Automatic detection of location coordinates via GPS and interactive map pin-pointing.
- **Live Media Capture**: On-device camera and gallery integration to attach photo proof of the issue.
- **Real-Time Tracking**: Status indicators (Submitted, Assigned, In Progress, Resolved) with timestamped progress logs.
- **History & Feed**: Personal dashboard to review past submissions and track updates.

### 👷 Municipal Worker Module
- **Task Assignment Dashboard**: View grievances assigned specifically to the worker's ward or domain.
- **Navigation & Details**: View complainant location, issue severity, and complaint descriptions.
- **Resolution Verification**: Mark issues as resolved with resolution remarks and updated field status.

### 🏛️ Admin & Management Portal
- **Centralized Grievance Registry**: Filter and search through incoming reports across categories and areas.
- **Worker Management**: Allocation of field personnel, worker dispatching, and resolution auditing.
- **🤖 Google Gemma 4 & Gemini AI Triage**: Automated vision and defect analysis (identifies potholes, garbage overflow, water leakage, streetlights, and damaged roads).
- **🛡️ AI Fraud & Spam Filtering**: Evaluates fraud probability and automatically flags or purges invalid, non-civic, or meme photo uploads.
- **⚡ Intelligent Auto-Assignment**: Automatically scores priority (1-5 scale) and assigns grievances to department workers.
- **🧹 Storage & Lifecycle Automation**: On-demand maintenance passes to purge resolved records past retention and clean up media storage.

---

## 🛠️ Technology Stack & Architecture

### **Mobile & Frontend**
- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) (SDK 54)
- **Routing**: [Expo Router](https://docs.expo.dev/router/introduction/) (File-based navigation under `/app`)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **UI Components & Styling**: NativeWind / React Native StyleSheet, Lucide & Expo Vector Icons
- **Animation & Gestures**: React Native Reanimated (v4), Gesture Handler
- **Maps & Geolocation**: Expo Location, Leaflet mapping

### **Backend, AI & Cloud Infrastructure**
- **AI & Computer Vision**: Google Gemma 4 (26B) & Gemini 2.5 Flash for vision triage, defect detection, and civic fraud classification
- **BaaS / Database**: [Supabase](https://supabase.com/) (PostgreSQL Database, Row-Level Security, Realtime Subscriptions)
- **Authentication**: Supabase Auth (Email / Password & Role-based Access)
- **Storage**: Supabase Storage buckets for complaint attachments and evidence photos
- **Build & Distribution**: EAS (Expo Application Services) Android APK & Web Build

---

## 📂 Project Directory Structure

```text
FinaldeployFYP/
├── app/                      # Expo Router application screens & routing
│   ├── (auth)/               # Authentication screens (Login, Signup, Forgot Password)
│   ├── (tabs)/               # Main navigation tabs (Home, Complaints, Profile)
│   ├── complaint/            # Complaint submission & detail views
│   └── _layout.tsx           # Root navigation layout
├── Areavoice admin/          # Administrative portal dashboard
├── assets/                   # App icons, splash screens, and static images
├── components/               # Reusable UI widgets and custom elements
├── dist/                     # Optimized web build assets
├── src/                      # Core business logic, services, and hooks
│   ├── config/               # Supabase & backend configuration
│   ├── hooks/                # Custom React hooks
│   └── types/                # TypeScript type definitions
├── supabase/                 # Supabase migration scripts and policies
├── .env.example              # Sample environment configuration template
├── app.json                  # Expo application configuration & permissions
├── eas.json                  # Expo Application Services build profiles
├── package.json              # Project dependencies and script declarations
├── supabase_schema.sql       # Database schema, table structures, and RLS policies
└── tsconfig.json             # TypeScript compiler settings
```

---

## ⚙️ Local Development & Setup Instructions

### Prerequisites
- **Node.js** (v18.x or v20.x recommended)
- **npm** or **yarn**
- **Expo Go** application installed on an Android / iOS testing device

### Step 1: Clone the Repository
```bash
git clone https://github.com/pawanng1/FY_Project.git
cd FY_Project
```

### Step 2: Install Dependencies
```bash
# Note: Use --legacy-peer-deps to preserve compatibility with pinned native modules
npm install --legacy-peer-deps
```

### Step 3: Configure Environment Variables
Create a `.env` file in the project root based on `.env.example`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

### Step 4: Run Development Server
```bash
# Start the Metro bundler
npm run start
```
Scan the generated QR code using the **Expo Go** app on your physical mobile device.

---

## 🗄️ Database Schema & Setup

The complete relational database schema and security policies are provided in [`supabase_schema.sql`](./supabase_schema.sql).

Key entities include:
- `profiles` – User accounts with role differentiation (`citizen`, `worker`, `admin`)
- `complaints` – Grievance entries with geographic coordinates (`latitude`, `longitude`), status, and urgency
- `categories` – Municipal categories (Sanitation, Roads, Street Lighting, Water Supply, Drainage)
- `complaint_updates` – Audit trail for resolution remarks, worker actions, and status updates

---

## 🎓 Academic Submission Details
- **Project Name:** AreaVoice (NagarSeva App)
- **Project Type:** Final Year Project (FYP) / Capstone Project
- **Developer / Submitter:** Pawan Kumar ([@pawanng1](https://github.com/pawanng1))
- **Status:** Complete & Tested
