# NEXORA backend

Yahan server, MongoDB, aur authentication APIs hain.

## Folders

- `src/routes/` — API URLs, jaise `/api/auth/login`
- `src/controllers/` — har API ka actual kaam
- `src/models/` — MongoDB mein user aur OTP ka structure
- `src/middleware/` — token check, admin check
- `src/config/` — database connection, seed users, settings
- `src/services/` — OTP email/SMS bhejne wala code

## Chalane ke liye

MongoDB local par chalna chahiye (`mongodb://127.0.0.1:27017`).

```bash
cd backend
npm install
npm run dev
```

Server: `http://localhost:4000`

Demo accounts:

- User: `demo@smartauth.com` / `9876543210` / `demo123`
- Admin: `zoe.k@example.net` / `9000000001` / `admin123`

## OTP delivery

- Real email ke liye `.env` mein `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` daalo.
- Real SMS ke liye Twilio keys daalo.
- Keys na hon to local Ethereal inbox use hota hai. OTP screen par `Open the OTP email` link aata hai.
- SMS keys na hon aur user phone choose kare, to OTP email par chala jata hai.
