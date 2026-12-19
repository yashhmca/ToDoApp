# TaskFlow – Personal To-Do App

A multi-user personal task manager.
Each user signs in to their own account

## Features
| **User accounts** | Register, login and logout. Separate account per user, passwords hashed with bcrypt, JWT sessions. |
| **Task management** | Create, view, edit and delete tasks. Mark complete or reopen. |
| **Task details** | Title, description, priority (low / medium / high) and due date & time. |
| **Task overview** | Pending, Upcoming, Overdue and Completed views with live counts, plus search, priority filter and sorting. |
| **Profile** | View/update name, email, phone and bio; change password (current password required). |
| **Privacy** | Enforced in the backend on every task operation. No admin, no sharing, no assigning. |

## Tech Stack
- **Frontend:** React.js
- **Backend:** Node.js with Express.js
- **Database:** MongoDB with Mongoose (browsable in MongoDB Compass)
- **Auth:** JSON Web Tokens + bcryptjs

## Quick Start 
Open two terminals in the project folder.
  
Terminal 1 – backend  (http://localhost:5001)
cd backend
npm install
npm run dev
 
Terminal 2 – frontend  (http://localhost:5173)
cd frontend
npm install
npm run dev

Open **http://localhost:5173**, create an account and start adding tasks.

The backend prints `MongoDB connected: 127.0.0.1/todo_app` when everything is wired up.

### See the data in MongoDB Compass

Connect to `mongodb://127.0.0.1:27017` and open the `todo_app` database to see the `users` and `tasks` collections.

## How the Three Parts Connect

```
React (browser)            Express API               MongoDB
http://localhost:5173  ->  http://localhost:5001  ->  mongodb://127.0.0.1:27017/todo_app
```

## Project Structure
```
ToDoWebApp/
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app, CORS, MongoDB connection
│   │   ├── models/index.js        # User and Task schemas
│   │   ├── middleware/index.js    # JWT auth, 404 and error handling
│   │   └── routes/                # auth.js, users.js, tasks.js (routes + logic)
│   ├── tests/privacy.test.js      # Automated privacy proof
│   └── .env.example
├── frontend/
│   └── src/
│       ├── main.jsx, App.jsx      # Entry point, routes, protected routes
│       ├── services/api.js        # Axios instance (adds the JWT header)
│       ├── context/AuthContext.jsx
│       ├── components/            # Navbar, TaskCard, TaskForm
│       ├── pages/                 # Auth (login + register), Dashboard, Profile
│       └── styles/index.css
├── screenshots/
└── README.md
```

## How User Accounts and Private Tasks Work
1. Passwords are hashed with bcrypt before saving, and the hash is never returned by the API.
2. Login returns a signed JWT. The frontend sends it as `Authorization: Bearer <token>` on every request.
3. The auth middleware (`backend/src/middleware/index.js`) verifies the token and sets `req.user.id`. All task and profile routes require it.
4. Every task has an owner: the `Task` schema has a required `user` field referencing its creator.
5. Ownership is enforced in the backend for every task operation:
   - **Create:** `user` is taken from the token, never from the request body.
   - **List and stats:** queries always include `{ user: req.user.id }`.
   - **View, edit, complete, delete:** tasks are looked up with `{ _id, user: req.user.id }`.
   - A task owned by someone else matches nothing, so the API returns **404** and it can't be read, changed or deleted, even when its id is known.
6. There is no admin role, task sharing, or assigning tasks to other users.

### Verify the privacy rule

With the backend running:

```bash
cd backend
npm run test:privacy
```
It registers two users and checks that user B gets `404` when trying to view, edit, complete or delete user A's task, that B's list and stats never include A's data, and that a `user` field sent in a request body is ignored. Every line should print `PASS`.

## Overview Logic
- **Pending:** not completed
- **Completed:** marked complete
- **Overdue:** not completed and the due date is in the past
- **Upcoming:** not completed and the due date is now or in the future

## Screenshots
Screenshots are stored in the `screenshots/` folder.