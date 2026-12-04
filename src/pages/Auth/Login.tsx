import { useState } from "react";
import "./Login.css";

interface LoginProps {
  onLogin: () => void;
}

function Login({ onLogin }: LoginProps) {
  const [governmentId, setGovernmentId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    // Temporary frontend authentication.
    // Real authentication will be connected to FastAPI later.
    if (!governmentId || !password) {
      setError("Please enter your Government ID and password.");
      return;
    }

    setError("");
    onLogin();
  };

  return (
    <main className="login-page">

      {/* Background decoration */}
      <div className="login-grid" />
      <div className="login-glow" />

      <section className="login-container">

        {/* Left information panel */}
        <div className="login-info">

          <div className="info-brand">
            <img
              src="/assets/logo/arborvision-logo.png"
              alt="ArborVision"
            />

            <div>
              <h2>ARBOR<span>VISION</span></h2>
              <p>MUNICIPAL TREE SAFETY NETWORK</p>
            </div>
          </div>

          <div className="info-content">
            <div className="info-label">
              SECURE OPERATIONS PLATFORM
            </div>

            <h1>
              Urban Tree Safety
              <br />
              <strong>Command Center</strong>
            </h1>

            <p>
              Centralized monitoring and hazard intelligence
              for authorized municipal safety personnel.
            </p>
          </div>

          <div className="info-status">
            <div className="status-line">
              <span className="online-dot" />
              <span>ARBORVISION NETWORK</span>
              <strong>OPERATIONAL</strong>
            </div>

            <div className="status-line">
              <span className="online-dot" />
              <span>SECURITY SERVICES</span>
              <strong>ACTIVE</strong>
            </div>
          </div>

          <div className="info-footer">
            MUNICIPAL ENVIRONMENTAL SAFETY SYSTEM
          </div>
        </div>

        {/* Login panel */}
        <div className="login-card">

          <div className="login-heading">
            <div className="lock-icon">
              <span>⌾</span>
            </div>

            <div>
              <div className="eyebrow">
                RESTRICTED ACCESS
              </div>

              <h2>Sign in to ArborVision</h2>

              <p>
                Authorized personnel authentication required.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin}>

            {/* Government ID */}
            <div className="form-group">
              <label htmlFor="governmentId">
                GOVERNMENT ID
              </label>

              <div className="input-wrapper">
                <span className="input-icon">ID</span>

                <input
                  id="governmentId"
                  type="text"
                  placeholder="Enter government ID"
                  value={governmentId}
                  onChange={(e) => setGovernmentId(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="password">
                PASSWORD
              </label>

              <div className="input-wrapper">
                <span className="input-icon">••</span>

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {/* Options */}
            <div className="login-options">

              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />

                <span className="custom-checkbox" />

                Remember this workstation
              </label>

              <button
                type="button"
                className="forgot-button"
              >
                Forgot password?
              </button>

            </div>

            {/* Error */}
            {error && (
              <div className="login-error">
                <span>!</span>
                {error}
              </div>
            )}

            {/* Login button */}
            <button
              type="submit"
              className="authenticate-button"
            >
              <span>AUTHENTICATE</span>
              <span className="arrow">→</span>
            </button>

          </form>

          {/* Security */}
          <div className="security-notice">
            <div className="security-icon">✓</div>

            <div>
              <strong>SECURE GOVERNMENT ACCESS</strong>
              <p>
                Your session is protected by ArborVision
                security protocols.
              </p>
            </div>
          </div>

          <div className="login-meta">
            <span>ARBORVISION v1.0</span>
            <span>•</span>
            <span>SECURE CONNECTION</span>
          </div>

        </div>

      </section>
    </main>
  );
}

export default Login;
