import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api";
import Brand from "./components/Brand";
import Sidebar from "./components/Sidebar";
import { IconButton, Spinner } from "./components/ui";
import ContainerDetail from "./pages/ContainerDetail";
import Containers from "./pages/Containers";
import Dashboard from "./pages/Dashboard";
import Images from "./pages/Images";
import Login from "./pages/Login";
import Networks from "./pages/Networks";
import PM2 from "./pages/PM2";
import Volumes from "./pages/Volumes";

// The component reference is for development only; it is not in the build.
const DesignSystem = import.meta.env.DEV
  ? lazy(() => import("./pages/DesignSystem"))
  : null;

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    if (!api.isAuthenticated()) {
      setChecking(false);
      return;
    }
    try {
      await api.verify();
      setAuthenticated(true);
    } catch {
      localStorage.removeItem("docsee_token");
    }
    setChecking(false);
  }

  if (DesignSystem && window.location.pathname === "/design-system") {
    return (
      <BrowserRouter>
        <Suspense fallback={<Spinner />}>
          <DesignSystem />
        </Suspense>
      </BrowserRouter>
    );
  }

  if (checking) {
    return (
      <div className="app__loading">
        <Spinner />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <BrowserRouter>
        <Login onLogin={() => setAuthenticated(true)} />
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <div className="app">
        <header className="topbar">
          <IconButton
            icon="menu"
            label="Open menu"
            variant="on-hull"
            onClick={() => setSidebarOpen(true)}
          />
          <Brand />
        </header>
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="app__main">
          <div className="app__page">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/containers" element={<Containers />} />
              <Route path="/containers/:id" element={<ContainerDetail />} />
              <Route path="/images" element={<Images />} />
              <Route path="/volumes" element={<Volumes />} />
              <Route path="/networks" element={<Networks />} />
              <Route path="/pm2" element={<PM2 />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
