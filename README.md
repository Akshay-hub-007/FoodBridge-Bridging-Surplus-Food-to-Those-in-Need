# FoodBridge

<div align="center">

### Bridging Surplus Food to Those in Need

**Share More. Waste Less. Feed More.**

A location-aware food donation platform connecting food donors with verified NGOs to reduce food waste and support communities facing food insecurity.

**[Live Demo](https://food-bridge-eight-vert.vercel.app/) · [GitHub Repository](https://github.com/Akshay-hub-007/FoodBridge-Bridging-Surplus-Food-to-Those-in-Need/)**

</div>

---

## About the Project

FoodBridge is a full-stack MERN application designed to make surplus food redistribution easier, faster, and more transparent.

Donors can publish surplus food listings, while verified NGOs can discover nearby donations, request food, and confirm pickups. Administrators can verify NGO accounts and monitor platform activity.

The platform aims to reduce food wastage and help surplus food reach communities that need it.

## Features

- **Authentication and authorization:** JWT-based authentication with donor, NGO, and admin roles.
- **Donation management:** Create, edit, delete, and track food donations.
- **Image uploads:** Upload donation images using Cloudinary and Multer.
- **Location-based discovery:** Find nearby donations using browser geolocation and MongoDB geospatial queries.
- **Donation claim workflow:** NGOs can request donations, and donors can approve or reject requests.
- **Pickup confirmation:** NGOs can confirm successful food pickups.
- **Real-time notifications:** Socket.IO notifications for donation and claim updates.
- **NGO verification:** Administrators can approve or reject NGO registrations.
- **Admin dashboard:** Monitor users, donations, platform statistics, and top donors.
- **Automated expiry:** Scheduled jobs automatically expire outdated donations.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Routing and UI | React Router, Lucide React |
| API communication | Axios |
| Maps | Leaflet, React Leaflet, OpenStreetMap |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Image storage | Cloudinary, Multer |
| Real-time communication | Socket.IO |
| Scheduled jobs | node-cron |
| Development tools | VS Code, Code0 |

## Application Architecture

```text
                   React + Vite
                        |
                  Vercel Hosting
                        |
              REST API / Socket.IO
                        |
                  Render Hosting
                        |
                  Express Server
                        |
           Authentication & Application Logic
                        |
          +-------------+-------------+
          |             |             |
       MongoDB       Cloudinary     Socket.IO
        Atlas          Images      Real-time events
```

The React frontend is hosted on Vercel and communicates with the Express backend deployed on Render. MongoDB Atlas stores application data, Cloudinary stores uploaded images, and Socket.IO supports real-time communication.

## Live Application and Deployment

| Component | Hosting platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | MongoDB Atlas |
| Image storage | Cloudinary |

- **Live application:** https://food-bridge-eight-vert.vercel.app/
- **GitHub repository:** https://github.com/Akshay-hub-007/FoodBridge-Bridging-Surplus-Food-to-Those-in-Need/

The frontend communicates with the backend through REST APIs and Socket.IO. Production environment variables and CORS settings are configured separately for the frontend and backend.

## Screenshots and Demo

Explore the deployed application:

**[Open FoodBridge](https://food-bridge-eight-vert.vercel.app/)**

### Login and Registration

![FoodBridge login screen](images/login.png)

![FoodBridge registration screen](images/register.png)

### Donor Dashboard

![FoodBridge donor dashboard](images/donation-dashboard.png)

### NGO Dashboard and Nearby Donations

![FoodBridge NGO dashboard and nearby donations](images/ngo-dashboard.png)

### Admin Dashboard

![FoodBridge admin dashboard](images/admin.png)

## Getting Started

### Prerequisites

- Node.js LTS
- npm
- MongoDB local instance or MongoDB Atlas account
- Cloudinary account

### 1. Clone the repository

```bash
git clone https://github.com/Akshay-hub-007/FoodBridge-Bridging-Surplus-Food-to-Those-in-Need.git
cd FoodBridge-Bridging-Surplus-Food-to-Those-in-Need
```

### 2. Backend setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge

JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend:

```bash
npm run dev
```

The backend will run at `http://localhost:5000` if configured with port 5000.

### 3. Frontend setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

> **Repository structure note:** These commands assume the project folders are named `backend` and `frontend`. If your repository uses `server` and `client`, use those actual folder names instead. Also confirm the backend's development script in `package.json`; use the script defined by your project.

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `PORT` | Local backend server port; Render provides a runtime port in deployment |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration duration |
| `CLIENT_URL` | Allowed frontend origin |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Frontend

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL, including `/api` |
| `VITE_SOCKET_URL` | Backend origin used for Socket.IO |

### Production configuration

Set the backend variables in the Render service's Environment settings. Set the frontend variables in the Vercel project's Environment Variables settings.

For production, configure the frontend variables using your actual Render service URL:

```env
VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
VITE_SOCKET_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

Replace the example hostname with the real Render URL. Configure `CLIENT_URL` on Render to match the deployed Vercel frontend origin. The Express CORS and Socket.IO CORS configurations must allow that origin.

Never commit `.env` files, credentials, or API secrets to GitHub.

## API Overview

The following routes describe the intended API surface. Confirm the exact route names and HTTP methods against the backend route files in the repository before relying on this table.

Base URL for local development:

```text
http://localhost:5000/api
```

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a donor or NGO |
| POST | `/auth/login` | Authenticate a user |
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
| GET | `/donations/claims/history` | View claim history, if mounted at this path |

### Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/stats` | Get platform statistics |
| GET | `/admin/ngos/pending` | Get pending NGO registrations |
| PATCH | `/admin/ngos/:id/verify` | Approve an NGO |
| PATCH | `/admin/ngos/:id/reject` | Reject an NGO |
| GET | `/admin/users` | List users |
| GET | `/admin/donations` | List donations |
| GET | `/admin/top-donors` | Get top donors |

Protected endpoints require a JWT in the request header:

```http
Authorization: Bearer <token>
```

## Donation Lifecycle

```text
Available
    |
    v
Claim Requested
    |
    +---- Donor rejects ----> Available
    |
    +---- Donor approves --> Claimed
                                  |
                                  v
                              Picked Up
```

A donation may also become expired when its pickup deadline passes, depending on its status and the expiry-job rules implemented by the backend.

## Project Structure

The following is a representative structure. Update it if the actual repository uses different folder or file names.

```text
FoodBridge/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── jobs/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── socket.js
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── images/
└── README.md
```

## AI Development Experience – Code0

During the development of FoodBridge, I used the Code0 VS Code extension as an AI-assisted development tool. It supported my workflow while I worked through code understanding, implementation, debugging, and code improvement.

I treated AI-generated suggestions as assistance rather than accepting them blindly. I reviewed the relevant code, checked how changes fit into the application, and tested functionality during development.

### Development activities

Document only activities that accurately reflect how Code0 was used during the actual project work.

**1. Understanding the codebase**

- Used Code0 to help understand the project structure and the responsibilities of different files and components.
- Used its assistance to follow how frontend components communicate with backend APIs.
- Reviewed the relevant files and application flow independently.

**Outcome:** Helped me understand the existing implementation and navigate the codebase more effectively.

**2. Frontend component development**

- Used Code0 for assistance while working on React components and user-interface implementation.
- Reviewed component structure, state handling, and integration with existing pages.
- Ran the application and checked the resulting interface in the browser.

**Outcome:** Supported the frontend development workflow and helped with component implementation.

**3. Backend API development**

- Used Code0 as an aid while working on Express routes, controllers, and API-related tasks.
- Reviewed request handling and the interaction between backend logic and MongoDB.
- Checked API behavior during development.

**Outcome:** Assisted with backend implementation and understanding API workflows.

**4. Debugging and error resolution**

- Used Code0 to help investigate development errors and understand possible causes.
- Reviewed suggested fixes and inspected the affected code.
- Re-ran the application and tested the relevant functionality.

**Outcome:** Made debugging more systematic and helped investigate issues during development.

**5. Code review and improvement**

- Used Code0 to assist with reviewing existing code and identifying possible improvements.
- Evaluated suggestions before incorporating changes.
- Checked the updated implementation to ensure existing functionality continued to work.

**Outcome:** Supported code readability and maintainability improvements.

> **Assessment note:** Keep only the activities you genuinely performed with Code0. Be prepared to explain one example of the prompt or task, what you changed, and how you verified the result.

## Future Enhancements

- More advanced location-based donation recommendations.
- Donation analytics and reporting.
- Persistent notification history.
- Improved food donation tracking.
- Enhanced mobile responsiveness.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Commit with a clear message.
5. Push the branch and open a pull request.

## Impact

> Good food should reach people, not landfills.

FoodBridge aims to make surplus food redistribution more accessible, efficient, and transparent by connecting donors with verified NGOs.

**Share More. Waste Less. Feed More.**
