import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { useAuth } from "./AuthContext";
import { HOME, MENUS, ROLE_LABEL } from "./menu";
import { APP_NAME, Banner, Logo } from "./ui";
import ThemeToggle from "./ThemeToggle";

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false)
  
  function Deco() {
  return (
    <div className="deco" aria-hidden="true">
      <i className="blob b1" /><i className="blob b2" /><i className="blob b3" />
      <span className="bub u1" /><span className="bub u2" />
      <span className="bub u3" /><span className="bub u4" />
      <svg className="wave" viewBox="0 0 1440 220" preserveAspectRatio="none">
        <path className="w1" d="M0 120 C240 40 480 200 720 120 C960 40 1200 180 1440 100 V220 H0 Z" />
        <path className="w2" d="M0 160 C260 100 520 220 780 150 C1040 80 1240 200 1440 150 V220 H0 Z" />
      </svg>
    </div>
  );
}

  const items = MENUS[user.role];
  const current =
  items.find((i) => i.to === pathname) ||
  (pathname.endsWith("/nota")
    ? { label: "Nota Transaksi", theme: "theme-butter", desc: "Nota siap dicetak dan bisa disimpan sebagai bukti transaksi." }
    : items[0]);
  useEffect(() => {
    setOpen(false);
    document.title = `${current.label} · ${APP_NAME}`;
  }, [pathname, current.label]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`page ${current.theme}`}>
      <a href="#konten" className="skip-link">Lewati ke konten</a>
    <Deco />
    <div className="shell">
        <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Navigasi utama">
          <div className="sidebar-head">
            <Logo />
            <ThemeToggle />
          </div>
          <nav className="nav">
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end>
                <Icon size={19} aria-hidden="true" />{label}
              </NavLink>
            ))}
          </nav>
          <div className="me">
            <span className="avatar" aria-hidden="true">{user.nama.charAt(0)}</span>
            <div>
              <b>{user.nama}</b>
              <small>{ROLE_LABEL[user.role]}</small>
            </div>
            <button className="btn" onClick={logout}>
              <LogOut size={17} aria-hidden="true" /> Keluar
            </button>
          </div>
        </aside>
        <div className={`scrim ${open ? "show" : ""}`} onClick={() => setOpen(false)} />

        <div className="main">
            <span key={pathname} className="route-bar" aria-hidden="true" />
          <header className="topbar merged">
            <button
              className="menu-btn" aria-label="Buka menu"
              aria-expanded={open} onClick={() => setOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <h1>{current.label}</h1>
            <span className="role-pill">{ROLE_LABEL[user.role]}</span>
            <ThemeToggle className="theme-toggle-topbar" />
          </header>
          <main id="konten" key={pathname} tabIndex={-1} className="content">
            {pathname !== HOME[user.role] && (
              <Banner title={current.label} sub={current.desc} />
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}