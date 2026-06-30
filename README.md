# Pen Testing Orchestrator Security - Day 23

Safe, production-style CommonJS Node.js project for orchestrating mock penetration testing workflows.

## Safety Note

This project does **not** perform real attacks, port scans, exploitation, brute force, or requests to external targets.

All analysis is limited to local in-memory mock JSON security profiles. The scanner only evaluates simulated security flags and generates findings from that local data.

## Features

- Express API with centralized error handling
- JWT authentication with bcryptjs password hashing
- Role-based authorization
- Mock scan plan orchestration
- Job queue and execution tracking
- Safe local-only vulnerability simulation
- Risk scoring and report generation
- Audit logging
- Jest and Supertest coverage

## Roles

- `admin`
- `security_engineer`
- `pentest_operator`
- `viewer`

## Architecture

The codebase uses a layered structure:

- `src/routes/` handles HTTP wiring
- `src/middleware/` handles auth, authorization, and errors
- `src/services/` contains business logic
- `src/storage/` holds in-memory data only
- `src/utils/` contains shared helpers

### Flow

1. Register or log in a user
2. Create a scan plan against a mock profile
3. Queue a job from the plan
4. Run the job as an assigned operator
5. Generate findings from the local mock profile
6. Score the risk and create a report
7. Review audit logs and report history

## Setup

```bash
npm install
npm test
```

## Scripts

- `npm start` starts the API
- `npm run dev` starts with Node watch mode
- `npm run demo` runs the end-to-end solve workflow
- `npm test` runs Jest

## API Usage

### Health

`GET /health`

### Auth

`POST /auth/register`

```json
{
  "email": "engineer@example.com",
  "password": "EngineerPass!234",
  "role": "security_engineer"
}
```

`POST /auth/login`

```json
{
  "email": "engineer@example.com",
  "password": "EngineerPass!234"
}
```

### Plans

`POST /plans`

```json
{
  "planName": "Mock Assessment",
  "targetName": "Vulnerable Mock Target",
  "scope": {
    "type": "mock_profile",
    "profileId": "vulnerable_profile",
    "description": "Local mock profile only"
  },
  "testModules": [
    "authentication_review",
    "csrf_review",
    "header_review"
  ],
  "scheduledBy": "engineer@example.com",
  "priority": "high"
}
```

`GET /plans`

`POST /plans/:id/jobs`

```json
{
  "assignedOperatorId": "user_..."
}
```

### Jobs

`POST /jobs/:id/run`

### Reports

`GET /reports`

`GET /reports/:id`

### Audit

`GET /audit`

## Mock Findings

The scanner can simulate:

- missing authentication
- weak password policy
- missing rate limiting
- missing security headers
- missing CSRF protection
- missing HTTPS flag
- exposed technology header
- missing audit logging

## Risk Scoring

Severity weights:

- low = 1
- medium = 4
- high = 7
- critical = 10

The report calculates `totalScore` and a derived `riskLevel`.

## Tests

Coverage includes:

- registration hashes password
- duplicate email rejection
- weak password rejection
- JWT login and invalid login handling
- missing token handling
- forbidden role handling
- plan creation
- scope rejection for unsafe targets
- job queueing
- job execution
- scanner findings
- risk scoring
- report generation
- audit logging
- end-to-end solve flow

## Production Considerations

- Replace the in-memory storage with a persistent database
- Externalize secrets such as `JWT_SECRET`
- Add structured logging and log shipping
- Add request validation libraries if the API grows
- Add background job processing for asynchronous execution
- Add pagination for reports and audit logs
- Add OpenAPI documentation
- Add more granular authorization if integrating with a real security program

