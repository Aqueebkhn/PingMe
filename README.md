# PingMe

PingMe is a real-time chat app built with React, Express, MongoDB, and Socket.IO. Visitors can try anonymous random chat without creating an account; registered users can also message other accounts and share files.

## Features

- **Anonymous random chat:** Match with another waiting visitor without signing in.
- **Automated fallback:** If no other visitor is available after a short wait, a clearly labeled scripted bot can chat with you. It is not an AI model.
- **Temporary anonymous conversations:** Anonymous messages are relayed in real time and are not saved to MongoDB.
- **Chat controls:** Leave, find another chat, or report a person during a conversation.
- **Accounts:** Sign up and log in with JWT-based authentication.
- **Registered-user messaging:** Browse the registered-user list, see online status, and send direct messages.
- **Media sharing:** Send images and files in registered-user chats through Cloudinary.
- **Profiles and themes:** Upload a profile photo and choose a UI theme.

> **Anonymous chat limitations:** The matchmaking queue is held in memory by one backend process. It is cleared when that process restarts and does not work across multiple backend instances. Reports are currently only logged by the server; they are not saved or reviewed. Add persistent moderation, stronger abuse prevention, and appropriate safety measures before opening anonymous chat to the public.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, DaisyUI, React Router, Zustand
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT in an HTTP-only cookie, bcryptjs
- **Uploads:** Cloudinary

## Project structure

```text
PingMe/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── lib/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── index.js
│   └── package.json
├── frontend/
│   └── hippy/
│       ├── src/
│       └── package.json
└── README.md
```

## Requirements

- Node.js (a current LTS release)
- npm
- MongoDB connection string for registered accounts and persistent direct messages
- Cloudinary account credentials for profile-photo and chat-file uploads

Anonymous matching and bot chats use Socket.IO and do not require a MongoDB account. The backend still attempts to connect to MongoDB at startup.

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/Aqueebkhn/PingMe.git
cd PingMe
```

### 2. Configure the backend

Create `backend/.env`:

```env
PORT=5001
MONGODB_URI=mongodb+srv://<database-user>:<password>@<cluster-host>/<database-name>
JWT_SECRET=replace-with-a-long-random-secret

# Required for profile photos and image/file sharing
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Replace the MongoDB placeholders with the connection details from MongoDB Atlas. Create a database user and allow your IP address in Atlas Network Access. Remove the angle brackets when entering real values. URL-encode special characters in the database password.

Generate a JWT secret locally, for example in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep `.env` private. Never commit or share database credentials, JWT secrets, or Cloudinary secrets.

Cloudinary credentials are needed only for uploads; the app can be used without them if you do not use profile-photo or file-upload features.

### 3. Install dependencies

```bash
cd backend
npm install
cd ../frontend/hippy
npm install
```

### 4. Start the backend

From the `backend` directory:

```bash
node src/index.js
```

The API and Socket.IO server run on port `5001` by default. Set `PORT` in `backend/.env` to change the backend port.

### 5. Start the frontend

In a second terminal, from `frontend/hippy`:

```bash
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend currently uses `http://localhost:5001` for the backend and Socket.IO.

## Trying anonymous chat

1. Open the app and choose **Find someone**.
2. To test visitor-to-visitor matching, open the app in two separate browser sessions and start a search in both.
3. If nobody else is waiting, the app connects you to the clearly labeled scripted bot after a short wait.
4. Use **Next** to find another chat, **Leave** to end the chat, or the report control to report a person.

Anonymous chat history is temporary and disappears when you leave or disconnect. The bot uses simple local response rules; it does not call an AI provider.

## Scripts

### Frontend (`frontend/hippy`)

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

### Backend

Start the backend with `node src/index.js` from the `backend` directory.

## Notes

- Add friend in the account experience browses existing registered users and opens a direct chat; friend requests are not implemented.
- Direct messages for registered accounts are stored in MongoDB.
- File and image uploads are limited to 5 MB by the app.
- The default development CORS configuration allows `localhost:5173` and `127.0.0.1:5173`. In production, set `CLIENT_URL` on the backend to the frontend origin (or a comma-separated list of allowed origins), and set `VITE_API_URL` on the frontend to the backend origin without a trailing slash or `/api` suffix. The frontend uses this URL for both HTTP requests and Socket.IO.

## Deploying frontend and backend to Railway

Deploy the backend and frontend as separate Railway services from this repository. In each service's **Settings → Build**, set the service's **Root Directory** so Railway builds from that app's folder.

### Backend service

1. Set **Root Directory** to `/backend`, **Build Command** to `npm ci`, and **Start Command** to `npm start`.
2. Add these variables in the service's **Variables**:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a long, random secret
   - `CLIENT_URL` = the frontend's public Railway URL, with no trailing slash
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` if you use uploads
3. Generate a public domain for the backend and confirm `https://<backend-domain>/health` returns `{"status":"ok"}`. Railway provides `PORT` automatically.

### Frontend service

1. Set **Root Directory** to `/frontend/hippy`, **Build Command** to `npm run build`, and **Start Command** to `npm run preview -- --host 0.0.0.0 --port $PORT`.
2. Set `VITE_API_URL` to the backend's public origin, for example `https://<backend-domain>` (no trailing slash and no `/api` suffix).
3. Generate a public domain for the frontend, then set the backend's `CLIENT_URL` variable to that exact origin.
4. Redeploy both services after setting the variables. `VITE_API_URL` is used when Vite builds the frontend, and `CLIENT_URL` controls both API and Socket.IO CORS. Test signup, login/logout, direct messages, uploads, and anonymous chat.

## Deploying the backend to Render

1. Push this repository to GitHub and create a Render account.
2. In Render, choose **New → Blueprint**, select this repository, and apply the `render.yaml` blueprint. It creates a Node web service rooted at `backend`; the `/health` endpoint is used for health checks.
3. In the new service's environment settings, set:
   - `CLIENT_URL` to `https://ping-me-8aa1.vercel.app` (no trailing slash). Add any other frontend origins as a comma-separated list.
   - `MONGODB_URI` to your MongoDB Atlas connection string. In Atlas Network Access, allow the backend's outbound IP addresses; if your hosting plan uses dynamic outbound IPs, `0.0.0.0/0` may be necessary, so use a dedicated database user with only the permissions this app needs and a strong password.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` if you want profile photos and file uploads.
   `JWT_SECRET` is generated by the blueprint. Keep all secrets in Render's environment settings, never in source control.
4. Wait for the service deployment to finish, then open `https://<your-render-service>.onrender.com/health`. It should return `{"status":"ok"}`.
5. In Vercel, open the frontend project's **Settings → Environment Variables** and add `VITE_API_URL` with the backend origin, for example `https://pingme-backend.onrender.com` (no `/api` suffix). Apply it to Production and redeploy the frontend.
6. Test account signup/login, direct messages, uploads, and anonymous chat on the Vercel site. Render's free service may take a short time to wake up after inactivity.

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Make and test your changes.
4. Open a pull request.

## License

This project is licensed under the MIT License.

## Author

**Aqueeb Khan**
GitHub: [Aqueebkhn](https://github.com/Aqueebkhn)
