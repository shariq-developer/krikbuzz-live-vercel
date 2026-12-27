# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live follows a client-server architecture. The frontend handles the user interface, the backend manages application logic, MySQL stores the data, and WebSockets deliver live updates.

I chose this structure to keep the frontend and backend separate and make the application easier to maintain and extend.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[User / Browser] --> B[React Frontend]
    B -->|REST API| C[Express Backend]
    B <-->|WebSocket| D[WebSocket Server]
    C --> E[Controllers and Middleware]
    E --> F[Prisma ORM]
    F --> G[(MySQL Database)]
    H[Ball Simulator] --> C
    H --> G
    H --> D
    C --> I[Google Gemini AI]
    C --> J[Email Service]
```

## 3. Main Components

### Frontend

Built with React and Vite.

The frontend provides:
- Live match scoreboard
- Ball-by-ball commentary
- Match predictions and leaderboard
- Fan chat
- Ask the Match interface
- Login, signup, and profile pages
- Admin dashboard

Axios is used for HTTP requests, while WebSockets handle live match and chat updates.

### Backend

Built using Node.js and Express.

The backend is responsible for:
- User authentication and authorization
- Match and score management
- Prediction processing and scoring
- Chat message handling and moderation
- AI commentary and match questions
- Admin-only simulator controls

Controllers handle the application logic, while middleware manages authentication and request restrictions.

### Database

MySQL is used to store application data. Prisma ORM handles database operations and schema management.

The database stores users, matches, ball deliveries, predictions, and chat messages.

### Real-time Communication

A WebSocket server handles live updates.

When the ball simulator generates a delivery:
1. The delivery is saved in MySQL.
2. The backend broadcasts the ball through WebSockets.
3. Connected clients receive the update.
4. The frontend updates the scoreboard and commentary feed.

The WebSocket connection also supports replaying missed deliveries using sequence numbers when a client reconnects.

## 4. Ball Simulator

Krikbuzz Live uses its own ball simulator for the demo match.

- The demo match uses the ID `demo`.
- A new delivery is generated approximately every 3 seconds.
- Each delivery receives an increasing sequence number.
- Runs, extras, wickets, overs, and innings are calculated from delivery data.
- Match data is stored in the database.
- The simulator continues generating deliveries while running.

This approach allows the application to demonstrate live cricket features without depending on an external cricket data provider.

## 5. Database Models

The main database models are:

| Model | Purpose |
|---|---|
| User | Stores account details, roles, and session information |
| Match | Stores match information and status |
| Ball | Stores each delivery, runs, extras, wickets, and sequence number |
| Prediction | Stores user predictions and awarded points |
| ChatMessage | Stores fan chat messages |

### Relationships

- One user can create multiple predictions.
- One match can have multiple ball deliveries.
- One match can have multiple predictions.
- One user can send multiple chat messages.
- Each prediction belongs to one user and one match.
- Each chat message belongs to one user and one match.

## 6. Prediction System

Users can predict the total runs scored in an upcoming over.

The available prediction buckets are:
- 0–5 runs
- 6–10 runs
- 11 or more runs

Predictions are locked when the target over starts.

Points are awarded after the over is completed:
- Exact prediction: 10 points
- Adjacent prediction: 3 points
- Incorrect prediction: 0 points

A user can submit only one prediction per innings and over.

## 7. AI Integration

Google Gemini is integrated for three main features:

**AI Commentary:** Generates short commentary based on the latest delivery information.

**Ask the Match:** Uses stored match data to answer questions about the match. It should not invent unavailable match information.

**Chat Moderation:** Checks user messages before they are stored.

Fallback handling is implemented for situations where AI services are unavailable or usage limits are reached.

## 8. Authentication and Security

- Passwords are hashed using bcryptjs.
- JWT is used for authenticated API requests.
- User roles are checked on the backend.
- Admin routes require admin authorization.
- Single-device login is implemented using session identifiers.
- Chat messages have rate limits and moderation checks.
- Sensitive configuration is stored in environment variables.

## 9. Technical Decisions and Trade-offs

**Custom simulator instead of an external cricket API:** This makes the demo independent of third-party cricket data availability and allows continuous testing.

**MySQL with Prisma:** Provides relational data storage and a structured way to manage database queries and migrations.

**WebSockets:** Used for immediate updates instead of repeatedly polling the server.

**Separate frontend and backend:** Keeps UI code independent from business logic and makes deployment easier.

**AI fallback handling:** Keeps core match functionality usable even when AI services are temporarily unavailable.

## 10. Future Improvements

- Integration with a verified live cricket data provider.
- Redis pub/sub for scaling real-time updates.
- Push notifications for important match events.
- Progressive Web App support.
- More detailed match analytics and innings summaries.

---

**Project:** Krikbuzz Live
**Developer:** Mohd Shariq