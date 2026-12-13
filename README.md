# Event Ticket Booking System (Eventix)

A full-stack **Event Ticket Booking System** built following **Test-Driven Development (TDD)** principles. The application features a RESTful Node.js/Express backend API connected to MongoDB and a responsive React + Tailwind CSS single-page application (SPA) that enables users to discover, filter, book, and cancel tickets for upcoming events while allowing administrators to manage event listings and seating capacity.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Setup & Installation](#local-setup--installation)
- [API Endpoints](#api-endpoints)
- [Application Screenshots](#application-screenshots)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)

---

## Features

- **User Authentication & Role-Based Access Control (RBAC):** Secure user registration and login using `bcryptjs` password hashing and JSON Web Tokens (`JWT`), separating regular `user` permissions from `admin` privileges.
- **Event Management (Admin Only):** Create, update, and delete events while enforcing strict uniqueness on `eventCode`, plus admin seat-capacity controls in the UI.
- **Event Discovery & Multi-Criteria Search:** Browse all upcoming events sorted chronologically and filter by event name, venue, category (`concert`, `conference`, `sports`, `theatre`), date range, and INR price range (`₹`).
- **Ticket Booking & Cancellation UI:**
  - Enforces whole-number ticket quantities (`>= 1` and `<= seatsAvailable`).
  - Prevents booking sold-out or past events.
  - Displays live total price calculation in INR (`₹`) before confirmation.
  - Lists user bookings with status badges and cancellation controls for confirmed future events.
- **Test-Driven Development (TDD):** Built using a Red-Green-Refactor workflow with automated Jest + Supertest integration tests covering authentication, role guards, search filters, and validation rules.

---

## Tech Stack

- **Backend:** Node.js, Express.js (v5), MongoDB, Mongoose (v9), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Frontend:** React 19 (Vite), Tailwind CSS v4, HTML5, CSS3, Axios, React Router, Lucide Icons
- **Testing:** Jest, Supertest, `mongodb-memory-server`

---

## Project Structure

```text
ETBS/
├── backend/
│   ├── config/              # Database connection & DNS SRV fallback helper
│   ├── controllers/         # Request/response handlers (auth, events, bookings)
│   ├── middleware/          # JWT auth & admin role guard middleware
│   ├── models/              # Mongoose schemas (User, Event, Booking)
│   ├── routes/              # Express route definitions (auth, events, bookings)
│   ├── scripts/             # Seed script (seedAdmin.js)
│   ├── services/            # Core business logic (authService, eventService, bookingService)
│   ├── tests/               # Jest + Supertest integration test suites
│   ├── app.js               # Express application setup
│   ├── server.js            # Server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components & modals
│   │   ├── context/         # AuthContext (JWT & role) and ToastContext
│   │   ├── pages/           # Dashboard, Login, Register, MyBookings, AdminPanel
│   │   ├── services/        # Axios API client configuration
│   │   ├── utils/           # INR currency & date formatting helpers
│   │   ├── App.jsx          # Route configuration
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── screenshots/         # Application UI screenshots
├── prompts/                 # Raw, redacted AI chat transcript
├── .env.example             # Root environment variable template
├── .gitignore
├── package.json             # Root scripts for running backend, frontend, and tests
└── README.md
```

---

## Local Setup & Installation

### Prerequisites

- **Node.js** (v20 or higher)
- **npm** (v9 or higher)
- **MongoDB** (Local MongoDB instance or a MongoDB Atlas cluster URI)

### 1. Clone the Repository

```bash
git clone https://github.com/kabir6383/ETBS.git
cd ETBS
```

### 2. Install Dependencies

Install dependencies for both `backend/` and `frontend/`:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and set your values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/
JWT_SECRET=your_super_secret_jwt_key
```

*(Optional)* In `frontend/.env`, set `VITE_API_URL=http://localhost:5000/api` if your backend runs on a custom host/port.

### 4. Seed Admin Account & Sample Events (Optional)

```bash
npm --prefix backend run seed
```

This creates/updates the default admin user (`admin@eventix.com` / `Admin@2026`, customizable via `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`) and seeds 4 sample upcoming events.

### 5. Run the Application

Start both the Express backend (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`) from the root directory:

```bash
npm run dev
```

Or run them individually:

```bash
npm run backend
npm run frontend
```

Open `http://localhost:5173` in your browser.

---

## API Endpoints

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |

### Events
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Protected | List all upcoming events sorted by `dateTime` ascending |
| `GET` | `/api/events/search` | Protected | Search/filter events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |

### Bookings & Capacity
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": number }`) atomically for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": number }`) to an event |
| `GET` | `/api/bookings/me` | Protected | Get all bookings for the logged-in user |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel a user's own confirmed future booking and restore seats |

---

## Application Screenshots

### 1. User Login & Registration
![Login Screen](docs/screenshots/login.png)
![Registration Screen](docs/screenshots/register.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](docs/screenshots/dashboard.jpg)

### 3. Ticket Booking Modal
![Booking Modal](docs/screenshots/booking-modal.png)

### 4. My Bookings & Cancellation
![My Bookings](docs/screenshots/my-bookings.jpg)

### 5. Admin Event & Seat Management Panel
![Admin Panel](docs/screenshots/admin-panel.jpg)

---

## Test Report

Automated integration tests are written using **Jest**, **Supertest**, and **mongodb-memory-server** to verify API endpoints, JWT middleware, admin role guards, and business rules.

To run the test suite from the root directory (or inside `backend/`):

```bash
npm test
```

### Latest Test Execution Summary

```text
PASS backend/tests/bookings.test.js (10.407 s)
PASS backend/tests/events.test.js (5.944 s)
PASS backend/tests/auth.test.js
-----------------------|---------|----------|---------|---------|-------------------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s             
-----------------------|---------|----------|---------|---------|-------------------------------
All files              |   91.25 |    78.74 |   97.29 |   91.57 |                               
 backend               |    90.9 |     62.5 |      50 |    90.9 |                               
  app.js               |    90.9 |     62.5 |      50 |    90.9 | 13,28                         
 backend/controllers   |   92.15 |       50 |     100 |   92.15 |                               
  authController.js    |     100 |       50 |     100 |     100 | 8-20                          
  bookingController.js |   93.33 |      100 |     100 |   93.33 | 28                            
  eventController.js   |   88.46 |       50 |     100 |   88.46 | 23,35,59                      
 backend/middleware    |      90 |    83.33 |     100 |      90 |                               
  auth.js              |      90 |    83.33 |     100 |      90 | 10,26                         
 backend/models        |   94.11 |       50 |     100 |     100 |                               
  Booking.js           |     100 |      100 |     100 |     100 |                               
  Event.js             |     100 |      100 |     100 |     100 |                               
  User.js              |    90.9 |       50 |     100 |     100 | 35                            
 backend/routes        |     100 |      100 |     100 |     100 |                               
  authRoutes.js        |     100 |      100 |     100 |     100 |                               
  bookingRoutes.js     |     100 |      100 |     100 |     100 |                               
  eventRoutes.js       |     100 |      100 |     100 |     100 |                               
 backend/services      |   89.18 |    82.47 |     100 |   89.18 |                               
  authService.js       |   96.42 |    94.11 |     100 |   96.42 | 79                            
  bookingService.js    |   83.72 |    81.48 |     100 |   83.72 | 27,46,71-74,95,100,123        
  eventService.js      |   89.61 |    79.24 |     100 |   89.61 | 48,62,143,148,178,183,196,210 
-----------------------|---------|----------|---------|---------|-------------------------------

Test Suites: 3 passed, 3 total
Tests:       38 passed, 38 total
Snapshots:   0 total
Time:        21.468 s
```

### Frontend Verification

- `npm --prefix frontend run lint` (`oxlint`): `0` errors (`2` fast-refresh hook export warnings on Context files).
- `npm --prefix frontend run build` (`vite build`): `✓ built in 2.18s` (`dist/assets/index-kZDpmRIn.css` + `dist/assets/index-BPQ0V6HZ.js`).

---

## My AI Usage

### AI Tools Used
- **Gemini 4 Hydrogen (via Antigravity IDE):** Used across the entire project lifecycle following Test-Driven Development (TDD) and the AI Usage Policy, with all commits co-authored (`Co-authored-by: Gemini 4 Hydrogen <AI@users.noreply.github.com>`) and the full session transcript stored in [`prompts/antigravity-session.jsonl`](./prompts/antigravity-session.jsonl).

### All Parts Where AI Was Used
1. **Authentication & RBAC (TDD):** Used **Gemini 4 Hydrogen** to write Jest + Supertest integration tests (`backend/tests/auth.test.js`) first, then implement `models/User.js`, `middleware/auth.js`, `services/authService.js`, `controllers/authController.js`, `routes/authRoutes.js`, and `app.js`.
2. **Event Management & Search (TDD):** Used **Gemini 4 Hydrogen** to write failing tests (`backend/tests/events.test.js`) first, then implement `models/Event.js`, `services/eventService.js`, `controllers/eventController.js`, and `routes/eventRoutes.js` covering unique `eventCode` enforcement, upcoming-only sorting, and multi-parameter search (`/api/events/search`).
3. **Bookings, Cancellation & Seat Capacity (TDD):** Used **Gemini 4 Hydrogen** to write failing concurrency and validation tests (`backend/tests/bookings.test.js`) first, then implement `models/Booking.js`, `services/bookingService.js`, `controllers/bookingController.js`, `routes/bookingRoutes.js`, atomic seat decrement/restoration, and admin `add-seats`.
4. **React + Tailwind CSS Frontend:** Used **Gemini 4 Hydrogen** to build the SPA components and pages (`AuthContext.jsx`, `ToastContext.jsx`, `api.js`, `LoginPage.jsx`, `RegisterPage.jsx`, `EventsDashboard.jsx`, `EventCard.jsx`, `BookingModal.jsx`, `MyBookingsPage.jsx`, `AdminPanelPage.jsx`), configure Tailwind v4, and localize all pricing/filter labels to INR (`₹`).
5. **Database, Debugging & Tooling:** Used **Gemini 4 Hydrogen** to diagnose Jest/MongoDB driver `runtimeAdapters` metadata errors, implement the Windows `querySrv` DNS fallback in `backend/config/db.js`, write the idempotent admin/event seed script (`backend/scripts/seedAdmin.js`), configure root `package.json` scripts, and set up `.gitignore` and `.env.example`.
6. **Documentation & Transparency:** Used **Gemini 4 Hydrogen** to structure `README.md`, embed the Jest coverage report (`38/38` tests passing) and captured UI screenshots, and export the credential-redacted raw chat transcript to [`prompts/`](./prompts).

*(Manual steps performed directly: creating and supplying the MongoDB Atlas connection string, running and inspecting the app in the browser, testing booking/cancellation/admin flows interactively, capturing the live UI screenshots, and managing the GitHub repository.)*

### Reflection on AI Impact
Using **Gemini 4 Hydrogen** across every layer of the stack accelerated test authoring, modular backend/frontend scaffolding, and cross-environment debugging (such as Jest VM module handling with Mongoose 9 and Windows DNS SRV lookups). Pairing AI generation with strict Red-Green-Refactor TDD ensured every generated endpoint, edge case, and UI flow was continuously verified by automated tests and live browser runs rather than accepted blindly.
