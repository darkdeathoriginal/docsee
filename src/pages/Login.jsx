import { useState } from "react";
import { api } from "../api";
import Brand from "../components/Brand";
import { Button, Field, Notice } from "../components/ui";
import YardArt from "../components/YardArt";

export default function Login({ onLogin }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { token } = await api.login(password);
      localStorage.setItem("docsee_token", token);
      onLogin();
    } catch (err) {
      setError("Invalid password. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="login">
      <div className="login__art">
        <YardArt />
      </div>
      <main className="login__panel">
        <div className="login__form">
          <Brand />
          <h1>Sign in</h1>
          <p>Manage the containers on this host.</p>

          {error && <Notice title={error} />}

          <form onSubmit={handleSubmit}>
            <Field
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              autoFocus
            />
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={!password}
            >
              Sign in
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
