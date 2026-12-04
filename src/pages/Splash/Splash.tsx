import "./Splash.css";

function Splash() {
  return (
    <div className="splash-screen">
      <div className="splash-content">

        {/* Logo */}
        <div className="logo-wrapper">
          <img
            src="/assets/logo/arborvision-logo.png"
            alt="ArborVision"
            className="splash-logo"
          />
        </div>

        {/* Brand */}
        <div className="brand-name">
          ARBOR<span>VISION</span>
        </div>

        <div className="brand-subtitle">
          MUNICIPAL TREE SAFETY NETWORK
        </div>

        {/* Divider */}
        <div className="splash-divider" />

        {/* System Status */}
        <div className="system-status">
          <span className="status-dot" />
          <span>SYSTEM INITIALIZING</span>
        </div>

        {/* Loading */}
        <div className="loading-container">
          <div className="loading-bar">
            <div className="loading-progress" />
          </div>

          <div className="loading-text">
            SECURE CONTROL ENVIRONMENT
          </div>
        </div>

        {/* System checks */}
        <div className="system-checks">

          <div className="check-item">
            <span className="check-icon">●</span>
            <span>AI ENGINE</span>
          </div>

          <div className="check-item">
            <span className="check-icon">●</span>
            <span>CAMERA NETWORK</span>
          </div>

          <div className="check-item">
            <span className="check-icon">●</span>
            <span>DATABASE</span>
          </div>

        </div>

        <div className="security-text">
          AUTHORIZED GOVERNMENT PERSONNEL ONLY
        </div>

      </div>
    </div>
  );
}

export default Splash;
