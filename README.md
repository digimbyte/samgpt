# SamGPT

Static Vue cat chatbot hosted on Firebase Hosting, using Firebase Authentication, App Check, and Firebase AI Logic. No local backend is required.

## Local development

Copy `.env.example` to `.env` and fill in the Firebase configuration and reCAPTCHA Enterprise site key.

```sh
npm install
npm run dev
```

AI requests require a domain allowed by the reCAPTCHA key. Blocked topics, unavailable AI, and quota errors use the existing canned responses.

## Hosting

```sh
npm run build
firebase deploy --only hosting --project samgpt-online
```

Keep the Firebase project on the no-cost Spark plan. Do not attach billing or switch to a paid provider.
