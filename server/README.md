# Saarthi API

The API stores users and client reports in MongoDB. Groq credentials stay on
the server; the mobile app only sends microphone recordings and receives
transcripts and generated reports.

## Configure and run

1. Copy `server/.env.example` to `server/.env`, or keep your existing root
   `.env` (the server reads both files).
2. Set `mongodb_uri` (or `MONGODB_URI`), a Groq API key (`GROQ_API_KEY`, or
   the existing `LLM_API_KEY`), and a long random `JWT_SECRET`. Do not commit
   secrets. `GROQ_CHAT_MODEL` (or `LLM_MODEL`) selects the report model;
   `GROQ_API_BASE_URL` (or `LLM_API_URL`) selects the Groq API base.
3. Install and start the API from the repository root:

   ```powershell
   npm install --prefix server
   npm --prefix server run dev
   ```

4. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the API's
   `/api` URL. Use your computer's LAN IP address for a physical device.
5. Start the Expo app with `npx expo start`.

The API exposes registration/login, lawyer discovery, microphone transcription,
report generation, and case-management endpoints under `/api`. Audio is sent
to Groq for Whisper transcription and is not retained; the transcript and
generated report are saved in MongoDB when the report is generated.

The server logs each request and response with a request ID, status, and
duration. It does not log request bodies, authorization headers, audio, or
transcripts. Groq requests use the official `groq-sdk`. If Groq rejects a request, the
server logs the provider's status and error code and returns an actionable
error to the app.
