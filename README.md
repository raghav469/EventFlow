# EventFlow — Event Management & Registration Platform (MERN)

A full-stack **MERN (MongoDB, Express, React, Node.js)** platform where organizations sign up, create events, design custom no-code event landing pages, build dynamic registration forms, manage free ticket categories with capacity limits, and track/export participant registrations.

---

## Tech Stack & Rationale

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Frontend** | React 18 (Vite) + Tailwind CSS + React Router | Fast local dev/build, clean component reuse (e.g. sharing `LandingPageRenderer` between the Builder Preview and Public Page), and responsive utility-first styling. |
| **Backend** | Node.js + Express | Lightweight, modular REST API with straightforward middleware for JWT auth, tenant isolation, and Multer file uploads. |
| **Database** | MongoDB + Mongoose | The **Landing Page Builder** (ordered, heterogeneous sections) and **Dynamic Form Builder** (custom field definitions & participant `responses`) store flexible, nested structures that map naturally to MongoDB documents without complex EAV joins, while keeping `TicketCategory` and `Registration` in separate collections for atomic seat counting and fast indexing. |
| **Auth & Security** | `bcryptjs` + `jsonwebtoken` + `zod` | Salted password hashing, stateless JWT auth, strict server-side `organizationId` ownership checks, and schema-level input validation. |
| **File Storage** | `multer` (Local `/server/uploads`) | Zero-external-account local setup out of the box (easily swappable for Cloudinary/S3 in `server/src/middleware/upload.js`). |
| **Email** | `nodemailer` | Supports Gmail SMTP, Mailtrap, or Resend SMTP. Includes an automatic Ethereal/console fallback if SMTP credentials are omitted so local testing never crashes. |

---

## Database Schema (ER Diagram)

```
+----------------------+       1:N       +-----------------------------------+
|    Organization      |---------------->|               Event               |
+----------------------+                 +-----------------------------------+
| _id (ObjectId)       |                 | _id (ObjectId)                    |
| name                 |                 | organizationId (Ref)              |
| email (Unique)       |                 | slug (Unique)                     |
| phone                |                 | title, description, category      |
| passwordHash         |                 | date, startTime, endTime          |
| logoUrl              |                 | mode (online/offline), venue      |
| description          |                 | bannerUrl, logoUrl                |
| isActive (Boolean)   |                 | status (draft/published/closed/..)|
+----------------------+                 | maxCapacity, regStart, regEnd     |
                                         | landingPage { template, theme,    |
                                         |   hero, sections[] }              |
                                         | formFields[] { id, label, type,   |
                                         |   required, options[] }           |
                                         +-----------------------------------+
                                            | 1:N                      | 1:N
                                            v                          v
+----------------------+                 +-----------------------------------+
|    TicketCategory    |                 |           Registration            |
+----------------------+                 +-----------------------------------+
| _id (ObjectId)       |                 | _id (ObjectId)                    |
| eventId (Ref)        |<--- 1:N --------| ticketCategoryId (Ref)            |
| name, description    |                 | eventId (Ref), organizationId(Ref)|
| quantity             |                 | registrationCode (Unique)         |
| registeredCount      |                 | ticketCategoryName                |
+----------------------+                 | participantName, Email, Phone     |
                                         | responses (Mixed Key-Value Map)   |
                                         +-----------------------------------+
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `v18+` and `npm`
- MongoDB (local `mongod` or a free MongoDB Atlas cluster)

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, and optional SMTP credentials
npm run seed   # Optional: seeds a demo organization, published event, tickets, and sample registrations
npm run dev    # Starts Express API on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
npm run dev    # Starts Vite dev server on http://localhost:5173
```

## Production Deployment (Vercel)

- In the server Vercel project, set `CLIENT_URL` to `https://eventflow-client-chi.vercel.app` (include any additional frontend origins as a comma-separated list).
- In the client Vercel project, set `VITE_API_URL` to `https://event-flow-kappa-ten.vercel.app/api`.
- Set the server's `MONGO_URI` and `JWT_SECRET` in Vercel environment variables, then redeploy both projects after changing environment variables.

---

## Test Credentials (after running `npm run seed`)

- **Organization Account:**
  - Email: `hello@acmeevents.org`
  - Password: `Password123!`
- **Platform Admin Account (Bonus):**
  - URL: `http://localhost:5173/admin`
  - Email: `admin@eventflow.local` (or `ADMIN_EMAIL` in `server/.env`)
  - Password: `AdminPassword123!` (or `ADMIN_PASSWORD` in `server/.env`)

---

## Features Completed vs. Skipped

### Completed (Core Modules 1–9 + UI/UX)
- **Organization Auth:** Sign-up with logo upload, login, logout, hashed passwords, and server-side tenant isolation on every protected endpoint.
- **Organization Dashboard:** Summary metrics (total events, active/published events, total registrations), upcoming vs. past events, recent registrations, and quick event creation.
- **Event Creation:** Full event metadata, online/offline mode, banner and logo uploads.
- **Landing Page Builder:** 2 selectable templates (`modern`, `classic`), customizable primary color & font family, editable hero/highlights, 7 section types (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), add/remove/show-hide/reorder sections, and live preview.
- **Dynamic Registration Form Builder:** All 9 core field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), mandatory/optional toggle, custom options, and client + server validation.
- **Ticket Categories & Capacity:** Multiple free categories, per-category & overall event capacity limits, registration start/end windows, live remaining seats, and atomic `$inc` seat reservation to prevent overbooking.
- **Publishing & Public Link:** Unique slug URL (`/event/:slug`), publish/unpublish/close/cancel controls.
- **Participant Registration:** Saves dynamic responses, generates unique `EVT-XXXXXX` registration ID, confirmation view, and Nodemailer confirmation email.
- **Event Management Dashboard:** Per-event & per-ticket stats, participant detail modal, search by name/email/phone, filter by ticket category & date, and CSV export.

### Bonus Features Implemented
- **Platform Admin Panel (`/admin`):** Separate admin login to view platform-wide stats, activate/deactivate organizations, and take down events.
- **2 Landing Page Templates:** Modern Hero & Classic Editorial layouts.
- **Downloadable QR Code Ticket:** Generates a scannable QR code on the registration confirmation screen using `qrcode` (downloadable as PNG).

### Skipped / Known Limitations
- **Drag-and-drop section reordering & file-upload form fields:** Sections reorder via up/down buttons; file-upload form field type is omitted in favor of the 9 core field types.
- **Cloud image storage:** Uses local `multer` disk storage (`/server/uploads`) for zero-config local execution; ephemeral hosts like Render free tier would require swapping `upload.js` to Cloudinary/S3 for persistent images.

---

## Assumptions Made
1. **Free Events Only:** As specified, all ticket categories are free; no payment gateway or pricing fields are included.
2. **Slug Uniqueness:** Event slugs are auto-generated from the event title with a short random suffix if a duplicate exists, ensuring unique public URLs without forcing manual slug editing.
3. **Email Sandbox Fallback:** If `SMTP_HOST` / `SMTP_USER` are not configured in `.env`, the server logs the confirmation email preview instead of failing registration.
