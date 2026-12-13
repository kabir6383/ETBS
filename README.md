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
│   ├── controllers/         # Request/response handlers (auth, events)
│   ├── middleware/          # JWT auth & admin role guard middleware
│   ├── models/              # Mongoose schemas (User, Event)
│   ├── routes/              # Express route definitions (authRoutes, eventRoutes)
│   ├── scripts/             # Seed script (seedAdmin.js)
│   ├── services/            # Core business logic (authService, eventService)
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

### Bookings & Capacity (Frontend-Integrated Routes)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Protected | Book tickets (`{ "eventId", "ticketCount" }`) for an upcoming event |
| `GET` | `/api/bookings/my` | Protected | Get all bookings for the logged-in user |
| `PATCH` | `/api/bookings/:id/cancel` | Protected | Cancel a user's own confirmed future booking |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": number }`) to an event |

---

## Application Screenshots

> *Replace the paths below with your captured screenshots saved in `docs/screenshots/`.*

### 1. User Login & Registration
![Login Screen](docs/screenshots/login.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](docs/screenshots/dashboard.png)

### 3. Ticket Booking Modal
![Booking Modal](docs/screenshots/booking-modal.png)

### 4. My Bookings & Cancellation
![My Bookings](docs/screenshots/my-bookings.png)

### 5. Admin Event & Seat Management Panel
![Admin Panel](docs/screenshots/admin-panel.png)

---

## Test Report

Automated integration tests are written using **Jest**, **Supertest**, and **mongodb-memory-server** to verify API endpoints, JWT middleware, admin role guards, and business rules.

To run the test suite from the root directory (or inside `backend/`):

```bash
npm test
```

### Latest Test Execution Summary

```text
PASS backend/tests/events.test.js (9.169 s)
PASS backend/tests/auth.test.js

---------------------|---------|----------|---------|---------|-----------------------
File                 | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s     
---------------------|---------|----------|---------|---------|-----------------------
All files            |    92.5 |    76.92 |   96.42 |   92.96 |                       
 backend             |      90 |     62.5 |      50 |      90 |                       
  app.js             |      90 |     62.5 |      50 |      90 | 12,26                 
 backend/controllers |   90.62 |       50 |     100 |   90.62 |                       
  authController.js  |     100 |       50 |     100 |     100 | 8-20                  
  eventController.js |   86.36 |       50 |     100 |   86.36 | 23,35,59              
 backend/middleware  |      90 |    83.33 |     100 |      90 |                       
  auth.js            |      90 |    83.33 |     100 |      90 | 10,26                 
 backend/models      |   92.85 |       50 |     100 |     100 |                       
  Event.js           |     100 |      100 |     100 |     100 |                       
  User.js            |    90.9 |       50 |     100 |     100 | 35                    
 backend/routes      |     100 |      100 |     100 |     100 |                       
  authRoutes.js      |     100 |      100 |     100 |     100 |                       
  eventRoutes.js     |     100 |      100 |     100 |     100 |                       
 backend/services    |   92.78 |    81.96 |     100 |   92.78 |                       
  authService.js     |   96.42 |    94.11 |     100 |   96.42 | 79                    
  eventService.js    |    91.3 |    77.27 |     100 |    91.3 | 48,62,143,148,178,183 
---------------------|---------|----------|---------|---------|-----------------------

Test Suites: 2 passed, 2 total
Tests:       25 passed, 25 total
Snapshots:   0 total
Time:        13.954 s
```

---

## My AI Usage

### AI Tools Used
- **Google Gemini (Antigravity):** Used for architectural planning, breaking down requirements into a Test-Driven Development (TDD) roadmap, debugging environment/driver issues, and generating documentation templates.
- **VS Code AI Assistant:** Used for scaffolding Jest/Supertest integration test suites, generating initial Mongoose schema and Express service boilerplate, and building Tailwind CSS component layouts on the React frontend.

### How I Used AI in My Workflow
1. **Architecture & TDD Planning:** Before writing code, I used AI to map out the database schemas (`User`, `Event`), identify edge cases (such as unique `eventCode` enforcement on updates and Express route ordering for `/search`), and structure a Red-Green-Refactor workflow.
2. **Test-First Generation:** For each implemented backend module (Authentication and Events), I generated failing Jest + Supertest test cases first, ran them to verify the Red phase, and then implemented the service/controller logic to turn the tests Green.
3. **Frontend Component Scaffolding:** After verifying the backend APIs, I used AI assistance to scaffold the React `AuthContext`, Axios interceptors, search filter controls, INR (`₹`) currency formatting, and responsive Tailwind CSS event cards, followed by manual testing and UI refinements.

### Reflection on AI Impact
Using AI tools accelerated repetitive setup tasks—such as configuring `mongodb-memory-server` test harnesses, writing boundary test cases, and styling responsive Tailwind layouts—allowing more focus on validating business rules, edge cases, and end-to-end user experience. Following strict TDD ensured that AI-generated code was continuously verified against explicit requirements, catching issues like Express route precedence (`/events/search` vs `/events/:id`), Jest/MongoDB driver metadata resolution, and Windows DNS SRV lookup fallbacks.
