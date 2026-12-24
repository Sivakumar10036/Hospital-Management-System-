# MedCore — Hospital Management System (Microservices Architecture)

A production-structured **Hospital Management System (HMS)** built with **7 independent Node.js/Express microservices**, an **Express API Gateway**, **RabbitMQ** event-driven messaging, **database-per-service MongoDB**, a **React.js** role-based frontend, and full **Docker Compose** orchestration.

---

## 1. Architecture Overview

```text
                        ┌───────────────────────────┐
                        │   React.js Frontend (:3000)│
                        │  Patient | Doctor | Admin  │
                        │       Superintendent       │
                        └─────────────┬─────────────┘
                                      │ HTTP / REST + JWT
                                      ▼
                        ┌───────────────────────────┐
                        │   API Gateway (:8080)      │
                        │  JWT Auth • RBAC • Rate    │
                        │  Limit • Timeouts • Health │
                        └──┬──┬──┬──┬──┬──┬──┬──────┘
                           │  │  │  │  │  │  │
        ┌──────────────────┘  │  │  │  │  │  └──────────────────┐
        ▼                     ▼  ▼  ▼  ▼  ▼                     ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ Auth Service │   │Patient Svc   │   │ Doctor Svc   │   │Appointment   │
│    (:5001)   │   │   (:5002)    │   │   (:5003)    │   │  Svc (:5004) │
│   auth_db    │   │  patient_db  │   │  doctor_db   │   │appointment_db│
└──────┬───────┘   └──────┬───────┘   └──────┬───────┘   └──────┬───────┘
       │                  │                  │                  │
       │                  │                  │   Outbox Pattern │
       ▼                  ▼                  ▼                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│                RabbitMQ (hospital_events + hospital_events_dlx)       │
└─────────────────────────┬──────────────────────────────┬──────────────┘
                          │                              │
                          ▼                              ▼
                 ┌──────────────┐               ┌──────────────┐
                 │ Billing Svc  │               │Notification  │
                 │   (:5006)    │               │  Svc (:5007) │
                 │  billing_db  │               │notification_ │
                 └──────────────┘               │     db       │
                                                └──────────────┘
        ┌───────────────────────────────────────────────────────┐
        │         Medical Record Service (:5005)                │
        │         medical_record_db + AuditLog                  │
        └───────────────────────────────────────────────────────┘
```

### Core Architectural Principles
- **Database-per-Service:** Each microservice owns its dedicated MongoDB instance (`auth-db` through `notification-db`). No service queries another service's database directly.
- **Synchronous REST + Asynchronous RabbitMQ:**
  - REST is used for immediate reads/validations (e.g., Appointment Service validating doctor availability via Doctor Service).
  - RabbitMQ (`hospital_events` topic exchange + `hospital_events_dlx` dead-letter exchange) handles decoupled workflows (`AppointmentBooked`, `AppointmentCancelled`, `AppointmentCompleted`, `PaymentCompleted`, `DoctorScheduleUpdated`).
- **Reliability & Concurrency:**
  - **Double-Booking Prevention:** Partial unique index `{ doctorId, appointmentDate, startTime }` on active appointments in `appointment_db`.
  - **Transactional Outbox Pattern:** Appointment Service persists events in `OutboxEvent` and relays them with publisher confirms.
  - **Idempotent Consumers & DLQ:** Billing and Notification consumers track `eventId` in `ProcessedEvent`, retry failed messages up to `MAX_EVENT_RETRIES`, and route exhausted messages to `billing_dlq` / `notification_dlq`.

---

## 2. Technology Stack

- **Frontend:** React 18, Vite, React Router v6, Axios, Lucide Icons
- **API Gateway:** Node.js, Express.js, `http-proxy-middleware`, `express-rate-limit`, `jsonwebtoken`
- **Backend Microservices:** Node.js 20, Express.js, Mongoose, `bcryptjs`, `jsonwebtoken`, `express-validator`, `nodemailer`
- **Databases:** MongoDB 7 (7 isolated instances)
- **Message Broker:** RabbitMQ 3 (with Management UI)
- **Containerization:** Docker & Docker Compose

---

## 3. Microservices Breakdown

| Service | Port | Database | Responsibilities |
| :--- | :---: | :--- | :--- |
| **API Gateway** | `8080` | — | Single entry point, JWT verification, RBAC guards, rate limiting, timeouts, aggregated `/health/services` |
| **Auth Service** | `5001` | `auth_db` | User registration, login, `bcrypt` hashing, JWT issuance, `TokenBlacklist` logout, roles (`Patient`, `Doctor`, `Admin`, `Superintendent`) |
| **Patient Service** | `5002` | `patient_db` | Patient profile CRUD, soft deactivation, appointment history lookup via Appointment Service |
| **Doctor Service** | `5003` | `doctor_db` | Doctor registration (Admin), specialization search, weekly schedules & leave dates, publishes `DoctorScheduleUpdated` |
| **Appointment Service** | `5004` | `appointment_db` | Slot availability, atomic booking, double-booking prevention, cancellation, Outbox events (`AppointmentBooked`, `AppointmentCancelled`, `AppointmentCompleted`) |
| **Medical Record Service** | `5005` | `medical_record_db` | Clinical records & prescriptions (Doctor-only writes), strict patient self-access, explicit Admin authorization, `AuditLog` |
| **Billing Service** | `5006` | `billing_db` | Auto-generates bills from `AppointmentBooked`, idempotent `POST /payments` via `Idempotency-Key`, secure payment provider interface, receipts, publishes `PaymentCompleted` |
| **Notification Service** | `5007` | `notification_db` | Consumes appointment, payment & schedule events, configurable `nodemailer` SMTP/mock delivery, notification history & reminders |

---

## 4. Setup & Docker Deployment

### Prerequisites
- Docker & Docker Compose installed
- (Optional for local non-Docker dev) Node.js 20+ & MongoDB

### Quick Start (Docker Compose)
1. Copy the root environment template:
   ```bash
   cp .env.example .env
   ```
   Update `JWT_SECRET` (and `SMTP_*` + `EMAIL_PROVIDER=smtp` if sending real emails).

2. Build and start the entire stack (17 containers: 7 MongoDBs, RabbitMQ, 7 microservices, API Gateway, React Frontend):
   ```bash
   docker-compose up --build -d
   ```

3. Check container health:
   ```bash
   docker-compose ps
   curl http://localhost:8080/health/services
   ```

4. Access the applications:
   - **Frontend UI:** `http://localhost:3000`
   - **API Gateway:** `http://localhost:8080`
   - **RabbitMQ Management UI:** `http://localhost:15672` (`guest` / `guest`)

### Useful Docker Commands
```bash
# View logs for a specific service
docker-compose logs -f appointment-service

# Test resilience: stop Notification Service while booking appointments
docker-compose stop notification-service
docker-compose start notification-service

# Stop all containers
docker-compose down

# Stop and remove database volumes (clean reset)
docker-compose down -v
```

---

## 5. Environment Variables

Root `.env` variables (see `.env.example`):
- `JWT_SECRET`: Shared signing secret for JWT verification across Gateway & services
- `JWT_EXPIRES_IN`: Access token TTL (default `1d`)
- `BCRYPT_SALT_ROUNDS`: Password hash cost factor (default `12`)
- `PROXY_TIMEOUT_MS`: API Gateway upstream timeout in ms (default `10000`)
- `CORS_ORIGIN`: Allowed frontend origin (default `http://localhost:3000`)
- `DEFAULT_CONSULTATION_FEE`: Fallback fee for event-generated bills (default `500`)
- `MAX_EVENT_RETRIES`: RabbitMQ consumer retry limit before DLQ (default `3`)
- `OUTBOX_POLL_INTERVAL_MS`: Outbox relay interval in ms (default `5000`)
- `EMAIL_PROVIDER`: `mock` or `smtp`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

---

## 6. API Endpoints (via API Gateway `http://localhost:8080`)

- **Gateway Health:** `GET /health`, `GET /health/services`
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /profile`, `POST /logout`
- **Patients (`/api/patients`):** `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /:id/appointments`
- **Doctors (`/api/doctors`):** `POST /`, `GET /`, `GET /specialization/:specialization`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/schedule`, `GET /:id/schedule`, `GET /:id/appointments`
- **Appointments (`/api/appointments`):** `POST /`, `GET /available-slots/:doctorId?date=YYYY-MM-DD`, `GET /patient/:patientId`, `GET /doctor/:doctorId`, `GET /:id`, `PUT /:id/cancel`, `PUT /:id/status`
- **Medical Records (`/api/medical-records`):** `POST /`, `GET /patient/:patientId`, `GET /:id`, `PUT /:id`
- **Billing (`/api/billing`):** `POST /bills`, `GET /bills/:id`, `GET /bills/patient/:patientId`, `POST /payments` (requires `Idempotency-Key` header), `GET /payments/:id`
- **Notifications (`/api/notifications`):** `GET /`, `GET /user/:userId`, `GET /:id`, `PUT /:id/read`, `POST /reminders`

---

## 7. Postman Testing Guide

1. Set Postman environment variables: `baseUrl = http://localhost:8080/api`, `token`, `patientId`, `doctorId`, `appointmentId`, `billId`.
2. **Auth:** Call `POST {{baseUrl}}/auth/register` and `POST {{baseUrl}}/auth/login` for `Patient`, `Doctor`, and `Admin` accounts. Save each JWT.
3. **Patient & Doctor Setup:**
   - With `Patient` token: `POST {{baseUrl}}/patients` → save `patientId`.
   - With `Admin` token: `POST {{baseUrl}}/doctors` → save `doctorId`.
4. **Concurrent Double-Booking Test:**
   - Configure `POST {{baseUrl}}/appointments` with the same `doctorId`, `appointmentDate`, `startTime`, and `endTime`.
   - Run 2 iterations in Postman Collection Runner / concurrent tabs → Request 1 returns `201 Created`; Request 2 returns `409 Conflict`.
5. **Medical Record Access Control:**
   - With `Doctor` token: `POST {{baseUrl}}/medical-records` → `201 Created`.
   - With `Admin` token (no audit headers): `GET {{baseUrl}}/medical-records/:id` → `403 Forbidden`.
   - With `Admin` token + `x-medical-access-authorized: true` + `x-access-reason: Audit #101` → `200 OK` (logged in `AuditLog`).
6. **Billing Idempotency & Security:**
   - Send `POST {{baseUrl}}/billing/payments` with `cardNumber` → `400 Bad Request`.
   - Send `POST {{baseUrl}}/billing/payments` twice with the same `Idempotency-Key` header → first returns `201 Created`, second returns `200 OK` without double-charging.
