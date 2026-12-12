# FoodBridge

<div align="center">

### Bridging Surplus Food to Those in Need

**Share More. Waste Less. Feed More.**

A location-aware food donation platform that connects donors with verified NGOs.

[Features](#features) • [Tech Stack](#tech-stack) • [Getting Started](#getting-started) • [API Overview](#api-overview) • [Project Structure](#project-structure)

</div>

## About

FoodBridge helps reduce food waste while supporting communities facing food insecurity. Donors publish surplus food listings, and verified NGOs can discover nearby donations, request them, and confirm pickup.

Administrators verify NGO accounts and monitor platform activity.

## Features

- JWT authentication with donor, NGO, and admin roles
- Food donation creation, editing, deletion, and status tracking
- Image uploads with Cloudinary and Multer
- Browser geolocation and MongoDB geospatial discovery
- NGO claim requests with donor approval or rejection
- Pickup confirmation and claim history
- Socket.IO notifications for claim and donation updates
- NGO verification and platform statistics for administrators
- Scheduled donation expiry processing

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Routing and UI | React Router, Lucide React |
| API communication | Axios |
| Maps | Leaflet, React Leaflet, OpenStreetMap |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Image storage | Cloudinary, Multer |
| Real-time updates | Socket.IO |
| Scheduled jobs | node-cron |

## Architecture

```text
React + Vite
     |
     | REST API / Socket.IO
     v
Express + Authentication + Donation Workflows
     |
     +--> MongoDB
     |
     +--> Cloudinary
```

## Getting Started

### Prerequisites

- Node.js LTS
- npm
- MongoDB local instance or MongoDB Atlas
- Cloudinary account

### 1. Clone the repository

```bash
git clone <repository-url>
cd frigg
```

### 2. Start the backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the server:

```bash
npm run dev
```

The API is available at `http://localhost:5000`.

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` if you need to override the defaults:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start Vite:

```bash
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

> If Vite selects another port, update `CLIENT_URL` in `backend/.env` and the Socket.IO CORS configuration to match.

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | JWT expiration duration |
| `CLIENT_URL` | Allowed frontend origin |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Frontend

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_SOCKET_URL` | Backend Socket.IO URL |

Never commit `.env` files or secrets.

## API Overview

Base URL:

```text
http://localhost:5000/api
```

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a donor or NGO |
| POST | `/auth/login` | Login |
| PATCH | `/auth/location` | Update the authenticated user's location |

### Donations

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/donations` | Create a donation |
| GET | `/donations/my` | Get the current donor's donations |
| GET | `/donations/nearby` | Find nearby available donations |
| GET | `/donations/:id` | Get donation details |
| PUT | `/donations/:id` | Update a donation |
| DELETE | `/donations/:id` | Delete a donation |
| PATCH | `/donations/:id/claim` | Request a donation |
| PATCH | `/donations/:id/claim/decision` | Approve or reject a claim |
| PATCH | `/donations/:id/pickup` | Confirm pickup |
| PATCH | `/donations/:id/cancel` | Cancel a donation |
| GET | `/donations/claims/history` | Get an NGO's claim history |

### Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/stats` | Platform statistics |
| GET | `/admin/ngos/pending` | Pending NGO registrations |
| PATCH | `/admin/ngos/:id/verify` | Approve an NGO |
| PATCH | `/admin/ngos/:id/reject` | Reject an NGO |
| GET | `/admin/users` | List users |
| GET | `/admin/donations` | List donations |
| GET | `/admin/top-donors` | Get top donors |

Protected endpoints require:

```http
Authorization: Bearer <token>
```

## Donation Lifecycle

```text
Available
   |
   | NGO requests
   v
Claim Requested
   |
   +--> Donor rejects --> Available
   |
   +--> Donor approves --> Claimed
                              |
                              | NGO confirms pickup
                              v
                          Picked up
```

## Project Structure

```text
frigg/
├── backend/
│   ├── config/
│   ├── controller/
│   ├── jobs/
│   ├── middleware/
│   ├── model/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── socket.js
└── frontend/
    ├── public/
    └── src/
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

## Testing Checklist

- Donor and NGO registration
- Login and JWT handling
- Role-based route protection
- NGO verification before claims
- Donation creation, editing, and deletion
- Cloudinary image uploads
- Location capture and nearby donation filtering
- Claim approval, rejection, and pickup confirmation
- Socket.IO notifications
- Scheduled expiry processing
- Admin verification, statistics, and top-donor reporting

## Deployment

- Deploy the frontend to a static host such as Vercel.
- Deploy the backend to a persistent Node.js host that supports WebSockets.
- Use MongoDB Atlas for the database.
- Configure production environment variables on the hosting providers.
- Use HTTPS and set the production frontend origin in HTTP and Socket.IO CORS.
- Configure `VITE_API_URL` and `VITE_SOCKET_URL` for the production backend.

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes with a clear message.
4. Push the branch.
5. Open a pull request.

## Impact

> Good food should reach people, not landfills.

FoodBridge connects food donors with verified NGOs to make surplus food redistribution more accessible, efficient, and transparent.
