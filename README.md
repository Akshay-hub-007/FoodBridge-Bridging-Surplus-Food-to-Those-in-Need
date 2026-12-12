






::: {align="center"} \# 🍱 FoodBridge \### Bridging Surplus Food to Those in Need. \*\*Share More. Waste Less. Feed More.\*\* A location-aware food donation platform that connects restaurants, food donors, and verified NGOs to make surplus food redistribution easier, faster, and more impactful. \[Features\](#-features) • \[Tech Stack\](#-tech-stack) • \[Getting Started\](#-getting-started) • \[API Overview\](#-api-overview) • \[Project Structure\](#-project-structure) :::
--- ## 🌍 About FoodBridge FoodBridge helps reduce food waste while
supporting communities facing food insecurity. Food donors can publish
details about surplus food, including quantity, food type, images,
pickup deadlines, and location. Verified NGOs can discover nearby
donations, request food, and confirm pickups. Administrators manage NGO
verification and monitor platform activity. ### 🎯 Mission Turn surplus
food into meaningful support by making food donation and collection
simple, transparent, and location-aware. --- ## ✨ Features ### 👤
Authentication & Roles - User registration and login. - JWT-based
authentication. - Password hashing with bcrypt. - Role-based access for
**Donors**, **NGOs**, and **Admins**. - Protected frontend
routes and backend endpoints. ### 🍲 Food Donation Management - Create
food donation listings. - Add food title, description, quantity, and
food type. - Upload food images using Cloudinary. - Set a pickup
deadline. - Edit or delete eligible donations. - Track donation status.
### 📍 Location-Based Discovery - Capture donor and NGO locations using
browser geolocation. - Store locations as GeoJSON points in MongoDB. -
Find nearby available donations using MongoDB geospatial queries. -
Display donation locations on an interactive map. - Search within a
configurable radius (5 km by default in the NGO dashboard). ### 🤝
Donation Claim Workflow 1. An NGO discovers an available donation. 2.
The NGO sends a claim request. 3. The donor approves or rejects the
request. 4. After approval, the NGO collects the food. 5. The NGO
confirms pickup. ### 🔔 Real-Time Notifications - Socket.IO connection
authenticated with JWT. - Notify nearby verified NGOs when a new
donation is posted. - Notify NGOs when a donor approves or rejects a
claim. ### 🛡️ Admin Management - Review pending NGO registrations. -
Approve or reject NGO accounts. - View users and donation activity. -
Monitor donation statuses and platform statistics. - View top food
donors. ### ⏰ Donation Expiry - Scheduled expiry job using
`node-cron`. - Automatically marks eligible donations as expired after
their deadline. --- ## 🧰 Tech Stack | Layer | Technologies |
|---|---| | Frontend | React, Vite, Tailwind CSS | | Routing
& UI | React Router, Lucide React | | API Communication | Axios |
| Maps | Leaflet, React Leaflet, OpenStreetMap | | Backend |
Node.js, Express.js | | Database | MongoDB, Mongoose | |
Authentication | JWT, bcrypt | | Image Storage | Cloudinary, Multer
| | Real-Time Communication | Socket.IO | | Scheduled Jobs |
node-cron | --- ## 🏗️ Architecture ```text
┌──────────────────────┐ │ FoodBridge │ │ React + Vite │
└──────────┬───────────┘ │ REST API │ Socket.IO │
┌──────────▼───────────┐ │ Express Server │ │ Authentication │ │ Role
Authorization │ │ Donation Workflows │ └───────┬───────┬──────┘ │ │
┌───────────▼─┐ ┌─▼────────────┐ │ MongoDB │ │ Cloudinary │ │ + Mongoose
│ │ Food Images │ └─────────────┘ └──────────────┘ ``` --- ## 🚀
Getting Started Follow these steps to run FoodBridge locally. ### 1.
Prerequisites Install the following: - Node.js (LTS recommended) - npm -
MongoDB local instance or MongoDB Atlas account - Cloudinary account for
image uploads - Git ### 2. Clone the repository ```bash git clone cd
FoodBridge ``` Replace `` with your Git repository URL. ### 3.
Install backend dependencies ```bash cd server npm install ```
Create a `.env` file inside the `server` directory: ```env
PORT=5000 MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
JWT_SECRET=replace_with_a_long_random_secret JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLIENT_URL=http://localhost:5173 ``` If Vite starts on another port,
update `CLIENT_URL` and your backend CORS configuration to match it.
Start the backend: ```bash npm run dev ``` The API should be
available at: ```text http://localhost:5000 ``` ### 4. Install
frontend dependencies Open another terminal: ```bash cd client npm
install ``` Create `client/.env`: ```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000 ``` Start the frontend:
```bash npm run dev ``` Open the local URL printed by Vite,
commonly: ```text http://localhost:5173 ``` > **Note:** Vite
may choose another port if the default port is already in use. Keep the
frontend URL, backend CORS origin, and Socket.IO CORS origin consistent.
--- ## 🔐 Environment Variables ### Backend --- `server/.env` |
Variable | Description | |---|---| | `PORT` | Backend
server port | | `MONGO_URI` | MongoDB connection string | |
`JWT_SECRET` | Secret used to sign JWTs | | `JWT_EXPIRES_IN` |
JWT expiration duration | | `CLOUDINARY_CLOUD_NAME` | Cloudinary
cloud name | | `CLOUDINARY_API_KEY` | Cloudinary API key | |
`CLOUDINARY_API_SECRET` | Cloudinary API secret | | `CLIENT_URL`
| Allowed frontend origin, if used by CORS | ### Frontend ---
`client/.env` | Variable | Description | |---|---| |
`VITE_API_URL` | Backend API base URL | | `VITE_SOCKET_URL` |
Backend Socket.IO URL | **Security:** Never commit `.env` files,
API secrets, database credentials, or JWT secrets. Add them to
`.gitignore`. Use environment variables configured by your hosting
provider in production. --- ## 🔌 API Overview Base URL: ```text
http://localhost:5000/api ``` The following is an overview of the
routes used by the application. Confirm route names against the Express
route files in your repository. ### Authentication --- `/auth` |
Method | Endpoint | Purpose | |---|---|---| | POST |
`/auth/register` | Register a donor or NGO | | POST |
`/auth/login` | Login | | PATCH | `/auth/location` | Update
authenticated user's location | ### Donations --- `/donations` |
Method | Endpoint | Purpose | |---|---|---| | POST |
`/donations` | Create a donation | | GET | `/donations/my` |
Get current donor's donations | | GET | `/donations/nearby` |
Find nearby available donations | | GET | `/donations/:id` | Get
donation details | | PUT | `/donations/:id` | Update a donation |
| DELETE | `/donations/:id` | Delete a donation | | PATCH |
`/donations/:id/claim` | Request a donation | | PATCH |
`/donations/:id/claim/decision` | Approve or reject a claim | |
PATCH | `/donations/:id/pickup` | Confirm pickup | | PATCH |
`/donations/:id/cancel` | Cancel a donation | ### Claim History The
claim-history route depends on how it is mounted in the Express
application. The frontend examples have used `/api/claims/history` and
`/api/donations/claims/history`; verify the actual route before
documenting or integrating it. ### Admin --- `/admin` | Method |
Endpoint | Purpose | |---|---|---| | GET |
`/admin/stats` | Platform statistics | | GET |
`/admin/ngos/pending` | Pending NGO registrations | | PATCH |
`/admin/ngos/:id/verify` | Approve an NGO | | PATCH |
`/admin/ngos/:id/reject` | Reject an NGO | | GET |
`/admin/users` | List users | | GET | `/admin/donations` | List
donations | | GET | `/admin/top-donors` | Get top donors |
Protected endpoints require a bearer token: ```http Authorization:
Bearer ``` --- ## 🔄 Donation Lifecycle ```text ┌───────────┐ │
Available │ └─────┬─────┘ │ NGO requests ▼ ┌─────────────────┐ │ Claim
Requested │ └────────┬────────┘ │ ┌────────┴────────┐ │ │ Donor approves
Donor rejects │ │ ▼ ▼ ┌─────────┐ ┌───────────┐ │ Claimed │ │ Available
│ └────┬────┘ └───────────┘ │ NGO confirms pickup ▼ ┌───────────┐ │
Picked up │ └───────────┘ Expiry job can mark eligible donations as
Expired. Donors can cancel eligible donations. ``` --- ## 📁
Project Structure The structure below is a representative layout. Keep
it aligned with the folders and filenames in your repository. ```text
FoodBridge/ │ ├── client/ │ ├── public/ │ ├── src/ │ │ ├── components/ │
│ ├── context/ │ │ │ ├── AuthContext.jsx │ │ │ └── SocketContext.jsx │ │
├── pages/ │ │ │ ├── Login.jsx │ │ │ ├── Register.jsx │ │ │ ├──
DonorDashboard.jsx │ │ │ ├── NGODashboard.jsx │ │ │ └──
AdminDashboard.jsx │ │ ├── services/ │ │ │ └── api.js │ │ ├── App.jsx │
│ ├── main.jsx │ │ └── index.css │ ├── .env.example │ └── package.json │
├── server/ │ ├── config/ │ ├── controllers/ │ ├── jobs/ │ ├──
middleware/ │ ├── models/ │ ├── routes/ │ ├── utils/ │ ├── socket.js │
├── server.js │ ├── seedAdmin.js │ ├── .env.example │ └── package.json │
├── .gitignore └── README.md ``` --- ## 🧪 Testing Checklist
Before deploying, verify the following: - 
Donor and NGO
registration work. - 
Login returns a valid JWT. - 
Admin
registration is not publicly available. - 
Protected routes reject
unauthenticated users. - 
NGO accounts cannot claim donations
before verification. - 
Donors can create, edit, and delete
eligible donations. - 
Food images upload successfully to
Cloudinary. - 
NGO location is saved correctly. - 
Nearby
donations are filtered by distance. - 
NGOs can request available
donations. - 
Donors can approve or reject claim requests. -

NGOs can confirm pickup after approval. - 
Socket.IO notifications
work. - 
Expired donations are updated by the scheduled job. - 
Admin can verify and reject NGOs. - 
Admin statistics and top
donor results are correct. --- ## 🚢 Deployment A possible deployment
arrangement: | Component | Hosting option | |---|---| | React
frontend | Vercel | | Express backend | Render or another persistent
Node.js host | | Database | MongoDB Atlas | | Food images |
Cloudinary | For production: 1. Configure production environment
variables. 2. Set the frontend origin in backend CORS and Socket.IO. 3.
Use HTTPS for the frontend and backend. 4. Configure the production API
and Socket.IO URLs in the frontend. 5. Keep the backend on a host that
supports persistent WebSocket connections. 6. Ensure scheduled expiry
jobs do not run multiple times unintentionally when scaling backend
instances. 7. Never expose secrets in frontend environment variables.
--- ## 🔮 Future Enhancements - Persistent in-app notification
history. - Email and SMS notifications. - Advanced NGO verification
documents. - Donation analytics and impact reports. - Search, filters,
and pagination. - Pickup scheduling and tracking. - Multi-language
support. - Improved accessibility and mobile experience. --- ## 🤝
Contributing Contributions and suggestions are welcome. 1. Fork the
repository. 2. Create a feature branch. 3. Commit your changes with a
clear message. 4. Push the branch. 5. Open a pull request describing
your changes. --- ## ❤️ Impact FoodBridge is built around a simple
idea: > Good food should reach people, not landfills. By connecting
food donors with verified NGOs, FoodBridge aims to make surplus food
redistribution more accessible, efficient, and transparent.

::: {align="center"} \### FoodBridge \*\*Share More. Waste Less. Feed More.\*\* 🌱 :::



