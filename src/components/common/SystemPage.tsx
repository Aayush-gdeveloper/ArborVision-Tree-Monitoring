import "./SystemPage.css";

interface SystemPageProps {
  eyebrow: string;
  title: string;
  description: string;
  code: string;
  status?: string;
}

function SystemPage({
  eyebrow,
  title,
  description,
  code,
  status = "MODULE READY",
}: SystemPageProps) {
  return (
    <section className="system-page">

      <div className="system-page-header">

        <div>
          <div className="system-page-eyebrow">
            {eyebrow}
          </div>

          <h1>{title}</h1>

          <p>{description}</p>
        </div>

        <div className="module-status">
          <span />
          {status}
        </div>

      </div>


      <div className="system-module-grid">

        <div className="module-panel module-main">

          <div className="module-code">
            {code}
          </div>

          <div className="module-center">

            <div className="module-icon">
              {code}
            </div>

            <h2>
              {title} Module
            </h2>

            <p>
              This ArborVision module is connected to the
              Control Center architecture and ready for
              operational implementation.
            </p>

          </div>

        </div>


        <div className="module-panel">

          <div className="panel-label">
            MODULE STATUS
          </div>

          <div className="status-value">
            <span />
            OPERATIONAL
          </div>

          <div className="panel-line" />

          <div className="panel-row">
            <span>SYSTEM</span>
            <strong>ARBORVISION</strong>
          </div>

          <div className="panel-row">
            <span>VERSION</span>
            <strong>1.0.0</strong>
          </div>

          <div className="panel-row">
            <span>ACCESS</span>
            <strong>AUTHORIZED</strong>
          </div>

        </div>

      </div>

    </section>
  );
}

export default SystemPage;
