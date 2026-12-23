# Frontend

Yahan user interface hai.

## Folders

- `public/` — logo, favicon, static files
- `src/pages/` — poori screens: Login, Register, Dashboard, Admin
- `src/components/` — chhote reusable UI pieces
- `src/api/` — backend ko request bhejne wala code
- `src/assets/` — images, icons, CSS files

## Login page ke files

- `package.json` — frontend packages aur `npm run dev`
- `index.html` — browser mein khulne wala page
- `src/main.jsx` — React app start karta hai
- `src/App.jsx` — login, dashboard, aur admin screens
- `src/pages/Login.jsx` — login form, validation, submit
- `src/pages/Register.jsx` — naya account banane ka form
- `src/pages/Admin.jsx` — admin panel
- `src/pages/Login.css` — login aur register dono ki styling
- `src/api/auth.js` — backend APIs ko call karta hai
- `src/index.css` — poore app ke common colors aur reset

## Chalane ke liye

Backend pehle start hona chahiye (`http://localhost:4000`).

```bash
cd frontend
npm install
npm run dev
```
