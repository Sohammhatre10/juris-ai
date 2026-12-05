# Juris AI

**Your story. Understood. The right legal help.**

Juris AI is a voice-first legal assistance platform that helps people explain their legal problems naturally and connect with suitable lawyers.

Clients can simply speak about their concerns. AI-powered speech transcription and language models transform their narratives into structured legal reports, making it easier for lawyers to understand cases and provide assistance.

## Features

- **Voice-first intake:** Describe legal problems through audio recordings.
- **AI transcription:** Convert speech into text using Groq Whisper.
- **Case understanding:** Generate structured reports with summaries, timelines, parties, urgency, and missing information.
- **Lawyer discovery:** Find lawyers based on practice areas and supported languages.
- **Case management:** Submit requests, track case status, and communicate with lawyers.
- **Dual interfaces:** Dedicated experiences for clients and lawyers.

## Tech Stack

| Component | Technology |
|---|---|
| Mobile App | React Native, Expo, TypeScript |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| AI / LLM | Groq, Llama 3.3 |
| Speech-to-Text | Groq Whisper |
| Authentication | JWT, bcrypt |
| State Management | Zustand |

## Architecture

```text
Client App
    |
    v
Audio Recording
    |
    v
Groq Whisper
(Speech-to-Text)
    |
    v
Groq LLM
(Case Understanding)
    |
    v
Structured Legal Report
    |
    v
Lawyer Discovery
    |
    v
Case Management
    |
    v
MongoDB
```

## Project Structure

```text
juris-ai/
├── assets/
├── src/
│   ├── navigation/
│   ├── screens/
│   │   ├── client/
│   │   ├── lawyer/
│   │   └── AuthScreen.tsx
│   ├── services/
│   ├── store/
│   └── theme/
├── server/
│   └── src/
│       ├── index.ts
│       ├── auth.ts
│       ├── groq.ts
│       └── models.ts
├── App.tsx
├── app.json
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 20+
- MongoDB
- Groq API Key
- Expo Go or an Android/iOS emulator

### 1. Clone the repository

```bash
git clone https://github.com/Sohammhatre10/juris-ai.git
cd juris-ai
```

### 2. Setup the backend

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/juris
GROQ_API_KEY=your_groq_api_key
GROQ_API_BASE_URL=https://api.groq.com/openai/v1
GROQ_CHAT_MODEL=llama-3.3-70b-versatile
JWT_SECRET=your_jwt_secret
```

Start the backend:

```bash
npm run dev
```

### 3. Setup the mobile app

From the project root:

```bash
npm install
```

Create `.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

For physical devices, replace `localhost` with your computer's local IP address.

### 4. Run the application

```bash
npx expo start
```

Scan the QR code using Expo Go or launch an emulator.

## Roadmap

- Multilingual speech recognition
- Context-aware lawyer recommendations
- Improved AI-driven case clarification
- Document and evidence uploads
- Real-time notifications
- Enhanced client-lawyer communication

## Disclaimer

Juris AI helps organize legal concerns and connect users with lawyers. AI-generated reports are intended for informational and intake purposes and should be reviewed by qualified legal professionals. They do not constitute legal advice.

## License

MIT License. See [LICENSE](LICENSE) for details.

---

**Juris AI** · Making legal help easier to access.
