import { useState } from "react";
import { NavLink } from "react-router-dom";
import { api } from "../api";
import { currentTheme, setTheme } from "../lib/theme";
import Brand from "./Brand";
import { Icon, IconButton } from "./ui";

const NAV_ITEMS = [
  { path: "/", icon: "dashboard", label: "Dashboard" },
  { path: "/containers", icon: "container", label: "Containers" },
  { path: "/images", icon: "image", label: "Images" },
  { path: "/volumes", icon: "volume", label: "Volumes" },
  { path: "/networks", icon: "network", label: "Networks" },
  { path: "/pm2", icon: "process", label: "PM2" },
];

export default function Sidebar({ isOpen, onClose }) {
  const [theme, setThemeState] = useState(currentTheme);
  const otherTheme = theme === "dark" ? "light" : "dark";

  function switchTheme() {
    setTheme(otherTheme);
    setThemeState(otherTheme);
  }

  return (
    <>
      {isOpen && <div className="sidebar__overlay" onClick={onClose} />}

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar__head">
          <Brand />
          <IconButton
            icon="close"
            label="Close menu"
            variant="on-hull"
            className="btn-close"
            onClick={onClose}
          />
        </div>

        <nav className="sidebar__nav" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className="nav-item"
              end={item.path === "/"}
              onClick={onClose}
            >
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__foot">
          <button type="button" className="nav-item" onClick={switchTheme}>
            <Icon name={otherTheme === "dark" ? "moon" : "sun"} />
            {otherTheme === "dark" ? "Dark theme" : "Light theme"}
          </button>
          <button
            type="button"
            className="nav-item"
            onClick={() => api.logout()}
          >
            <Icon name="logout" />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
