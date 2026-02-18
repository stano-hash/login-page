How to run the mock settings server

1. Open a terminal in the `dashboard` folder (where `mock-server.js` lives).
2. Install dependencies: `npm install` (this will install `express` and `cors`).
3. Start the server: `npm start` (defaults to port 4000).
4. Run the test script: `npm test` (verifies GET and POST endpoints).

Notes:
- The server persists settings, statements, payments, users and messages to `mock-settings.json`.
- The dashboard page tries `/api/settings` by default; if you run the server on a different port, set `window.__SETTINGS_API` to the full URL in the page JS (for example `window.__SETTINGS_API = 'http://localhost:4000'`).
- The server now serves static files from the `dashboard` folder so you can open `http://localhost:4000/dashboard trial 2.html` in your browser.
- Simple API key protection is available for mutating endpoints (POST/PUT/DELETE). Use the `x-api-key` request header or `?api_key=` query param; default key is `devkey`. Set `API_KEY` environment variable to override, or set `NO_AUTH=1` to disable auth for local testing.

Quick start:

1. Install dependencies: `npm install` (consider `npm i -D nodemon` if you'd like `npm run dev`).
2. Start the server: `npm start` (or `npm run dev` with nodemon).

Authentication notes:
- The server accepts an API key (legacy) via the `x-api-key` header or `?api_key=` query param. Default key: `devkey` (override with `API_KEY` env var).
- You can also authenticate using JWTs. A login endpoint is available: `POST /api/login` with JSON body `{ "username": "admin", "password": "password" }` (there is a default `admin` user in the mock data for testing).
- The login response contains `{ token }`. Use it in subsequent requests as `Authorization: Bearer <token>`.

Quick examples:

- Login and get token:
  curl -s -X POST -H "Content-Type: application/json" -d '{"username":"admin","password":"password"}' http://localhost:4000/api/login
- Create a user (requires auth):
  - Using JWT: curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer <token>" -d '{"username":"jdoe","password":"secret","name":"John Doe","email":"jdoe@example.com"}' http://localhost:4000/api/users
  - Using API key: curl -X POST -H "Content-Type: application/json" -H "x-api-key: devkey" -d '{"username":"jdoe","password":"secret","name":"John Doe","email":"jdoe@example.com"}' http://localhost:4000/api/users

- Register with email/password (public):
  curl -X POST -H "Content-Type: application/json" -d '{"username":"jill","password":"pw","name":"Jill","email":"jill@example.com"}' http://localhost:4000/api/register

- Register/login with OAuth (simulated, public):
  curl -X POST -H "Content-Type: application/json" -d '{"provider":"google","profile": { "id": "g123", "email":"joe@example.com", "name":"Joe" }}' http://localhost:4000/api/register/oauth

- Phone registration / OTP (mock):
  - Send code: curl -X POST -H "Content-Type: application/json" -d '{"phone":"+2547..."}' http://localhost:4000/api/otp/send
  - Verify code and create or sign-in user: curl -X POST -H "Content-Type: application/json" -d '{"phone":"+2547...","code":"123456","name":"Joe"}' http://localhost:4000/api/otp/verify
  - The OTP is logged to server console and returned in the response for convenience in the mock server.
- Use token to reset data:
  curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer <token>" -d '{}' http://localhost:4000/api/reset

- Or use API key to reset (legacy):
  curl -X POST -H "Content-Type: application/json" -H "x-api-key: devkey" -d '{}' http://localhost:4000/api/reset