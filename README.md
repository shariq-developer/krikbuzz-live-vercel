# Krikbuzz Live 🏏

**A live cricket experience with real-time updates, AI insights, and fan interaction.**

Krikbuzz Live is a cricket match platform I built to bring live match updates and fan engagement together in one place. It uses a custom ball simulator to generate deliveries and update the match continuously, so users can follow the game without manually refreshing the page.

I wanted to build more than just a scoreboard. That's why I added AI-powered commentary, match-related questions, predictions, a leaderboard, and live fan chat.

## ✨ Features

- **Live Scoreboard:** Follow the score, wickets, overs, and run rate as the match progresses.
- **Ball-by-Ball Commentary:** See every delivery with match details and commentary.
- **Custom Ball Simulator:** The demo match generates a new delivery approximately every 3 seconds.
- **AI Match Commentary:** Get short commentary based on the latest ball information.
- **Ask the Match:** Ask questions about match data and get answers based on stored information.
- **Match Predictions:** Predict the runs scored in an upcoming over and earn points.
- **Leaderboard:** Compare prediction scores with other fans.
- **Live Fan Chat:** Send messages and interact with other users in real time.
- **AI Chat Moderation:** Check messages before they are saved.
- **Authentication:** Signup, login, password reset, profile management, and single-device login.
- **Admin Controls:** Manage simulator actions through role-based access.
- **Responsive Design:** Use the application on desktop and mobile devices.

## 🛠️ Tech Stack

| Part | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| ORM | Prisma |
| Authentication | JWT, bcryptjs |
| Real-time communication | WebSockets |
| AI | Google Gemini |
| API communication | Axios |

## 📁 Project Structure

```text
Krikbuzz-Live/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── prisma/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   └── server.js
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
│
├── README.md
└── ARCHITECTURE.md
```

## 🚀 Getting Started

To run the project locally, follow these steps.

### 1. Clone the repository

```bash
git clone https://github.com/shariq-developer/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder and configure your database, authentication, AI, and email settings.

Generate the Prisma client and apply the existing migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Start the backend using the development script defined in `backend/package.json`.

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend API URL in its environment file according to the local backend address.

Start the frontend using the development script defined in `frontend/package.json`.

### 4. Open the application

Once both servers are running, open the local frontend URL shown by Vite in your browser.

## 🔐 Environment Variables

Create your own `.env` files using the required variable names from the backend and frontend configuration.

The project uses environment variables for:

- MySQL database connection
- JWT authentication secret
- Google Gemini API key
- Frontend/backend URL configuration
- Email service credentials

Never commit real API keys, passwords, database credentials, or private tokens to GitHub.

An `.env.example` file is provided separately for configuration guidance.

## 🧪 Testing

The following core features have been tested during local development:

- User signup and login
- Role-based access and admin controls
- Single-device login
- Live ball generation and incremental API updates
- WebSocket live updates and reconnection
- Prediction submission and duplicate prevention
- Prediction scoring and leaderboard
- Chat persistence, real-time delivery, moderation, and rate limiting
- AI commentary and Ask the Match
- Scoreboard and scorecard calculations
- Responsive frontend pages

## 🤖 AI Usage

Google Gemini is used for AI-powered features in this project.

- **Live Commentary:** Generates short commentary using the information from a cricket delivery.
- **Ask the Match:** Answers questions using available match data.
- **Chat Moderation:** Helps identify messages that violate chat guidelines.

AI responses are designed around the available match information. When AI services are unavailable or reach usage limits, fallback responses are used where implemented.

AI tools were used during development for guidance, debugging, and understanding implementation choices. I reviewed, tested, and worked with the project code throughout development.

## 👤 Developer

**Mohd Shariq**

B.Tech Computer Science and Engineering

GitHub: [shariq-developer](https://github.com/shariq-developer)

---

*Built with curiosity, code, and a love for cricket. 🏏*