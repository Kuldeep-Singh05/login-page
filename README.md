# NEXORA
Your Identity. Your Digital

Yeh project 2 hisson mein divide hai:

- `frontend/` — user ko dikhne wala hissa (login, register, dashboard, admin)
- `backend/` — server, MongoDB, aur login check karne wala hissa

Frontend ab backend APIs se connected hai. Users, passwords, OTP, aur admin actions MongoDB mein save hote hain.

## Chalane ke liye

Pehle MongoDB local par chalna chahiye.

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`

Demo accounts:

- User: `demo@smartauth.com` / `9876543210` / `demo123`
- Admin: `zoe.k@example.net` / `9000000001` / `admin123`
