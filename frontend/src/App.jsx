import { useEffect, useRef, useState } from "react";
import { clearSession, isAdmin, restoreSession } from "./api/auth.js";
import AuthSwitch from "./components/AuthSwitch.jsx";
import Admin from "./pages/Admin.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import "./pages/Login.css";

const titles = {
  login: "Sign in | NEXORA",
  register: "Register | NEXORA",
  forgot: "Forgot password | NEXORA",
  dashboard: "Dashboard | NEXORA",
  admin: "Admin | NEXORA",
};

const pageOrder = {
  login: 0,
  forgot: 1,
  register: 2,
};

const EXIT_MS = 220;
const ENTER_MS = 360;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [page, setPage] = useState("login");
  const [motion, setMotion] = useState("idle");
  const [direction, setDirection] = useState("forward");
  const nextPageRef = useRef(page);

  useEffect(() => {
    document.title = titles[page] ?? titles.login;
  }, [page]);

  useEffect(() => {
    let cancelled = false;

    restoreSession()
      .then((session) => {
        if (cancelled) {
          return;
        }
        setUser(session);
        setPage(session ? (isAdmin(session) ? "admin" : "dashboard") : "login");
      })
      .finally(() => {
        if (!cancelled) {
          setBooting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function navigateAuth(nextPage) {
    if (nextPage === page || motion !== "idle") {
      return;
    }

    setDirection(pageOrder[nextPage] >= pageOrder[page] ? "forward" : "back");

    if (prefersReducedMotion()) {
      setPage(nextPage);
      return;
    }

    nextPageRef.current = nextPage;
    setMotion("exit");
  }

  useEffect(() => {
    if (motion !== "exit") {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setPage(nextPageRef.current);
      setMotion("enter");
    }, EXIT_MS);

    return () => window.clearTimeout(timer);
  }, [motion]);

  useEffect(() => {
    if (motion !== "enter") {
      return undefined;
    }

    const timer = window.setTimeout(() => setMotion("idle"), ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [motion]);

  function handleLogin(nextUser) {
    setUser(nextUser);
    setPage(isAdmin(nextUser) ? "admin" : "dashboard");
    setMotion("idle");
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    setPage("login");
    setMotion("idle");
  }

  function handleUserUpdate(nextUser) {
    setUser(nextUser);
  }

  if (booting) {
    return (
      <main className="app-boot">
        <p>Loading NEXORA...</p>
      </main>
    );
  }

  if (user && isAdmin(user) && page === "admin") {
    return (
      <Admin
        user={user}
        onLogout={handleLogout}
        onOpenAccount={() => setPage("dashboard")}
      />
    );
  }

  if (user && page === "dashboard") {
    return (
      <Dashboard
        user={user}
        onLogout={handleLogout}
        onUserUpdate={handleUserUpdate}
        onOpenAdmin={isAdmin(user) ? () => setPage("admin") : undefined}
      />
    );
  }

  let authPage = (
    <Login
      onGoRegister={() => navigateAuth("register")}
      onGoForgot={() => navigateAuth("forgot")}
      onLogin={handleLogin}
    />
  );

  if (page === "register") {
    authPage = <Register onGoLogin={() => navigateAuth("login")} />;
  } else if (page === "forgot") {
    authPage = <ForgotPassword onGoLogin={() => navigateAuth("login")} />;
  }

  return (
    <AuthSwitch page={page} motion={motion} direction={direction}>
      {authPage}
    </AuthSwitch>
  );
}

export default App;
