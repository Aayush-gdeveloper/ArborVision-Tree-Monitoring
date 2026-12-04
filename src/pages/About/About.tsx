import "./About.css";

interface AboutProps {
  onEnterControlCenter: () => void;
}

function About({ onEnterControlCenter }: AboutProps) {
  return (
    <main className="about-page">

      {/* Background */}
      <div className="about-grid" />
      <div className="about-glow about-glow-one" />
      <div className="about-glow about-glow-two" />

      {/* Top Header */}
      <header className="about-header">

        <div className="about-brand">
          <img
            src="/assets/logo/arborvision-logo.png"
            alt="ArborVision"
          />

          <div>
            <div className="about-brand-name">
              ARBOR<span>VISION</span>
            </div>

            <div className="about-brand-subtitle">
              MUNICIPAL TREE SAFETY NETWORK
            </div>
          </div>
        </div>

        <div className="header-status">
          <span className="status-dot" />
          SYSTEM OPERATIONAL
        </div>

      </header>


      {/* Main Content */}
      <section className="about-content">

        {/* Eyebrow */}
        <div className="overview-label">
          SYSTEM OVERVIEW
        </div>

        {/* Heading */}
        <h1>
          Intelligent monitoring for
          <span> urban tree safety.</span>
        </h1>

        <p className="overview-description">
          ArborVision is a centralized environmental safety platform
          designed to help municipal teams detect, monitor and assess
          potential tree hazards using computer vision and real-time
          environmental intelligence.
        </p>


        {/* Mission */}
        <div className="mission-box">

          <div className="mission-number">
            01
          </div>

          <div>
            <div className="mission-label">
              MISSION
            </div>

            <h2>
              Safer cities.
              <span> Healthier nature.</span>
            </h2>

            <p>
              Transforming visual inspection data into actionable
              information for faster and better-informed municipal
              safety decisions.
            </p>
          </div>

        </div>


        {/* Process */}
        <div className="process-section">

          <div className="section-heading">
            <span>02</span>
            INTELLIGENCE PIPELINE
          </div>

          <div className="process-flow">

            <div className="process-item">
              <div className="process-icon">01</div>

              <h3>DETECT</h3>

              <p>
                Computer vision identifies trees
                and potential hazards.
              </p>
            </div>

            <div className="process-line" />

            <div className="process-item">
              <div className="process-icon">02</div>

              <h3>TRACK</h3>

              <p>
                ByteTrack assigns unique IDs
                and follows detected trees.
              </p>
            </div>

            <div className="process-line" />

            <div className="process-item">
              <div className="process-icon">03</div>

              <h3>ANALYZE</h3>

              <p>
                Detection and environmental
                conditions are evaluated.
              </p>
            </div>

            <div className="process-line" />

            <div className="process-item">
              <div className="process-icon">04</div>

              <h3>RESPOND</h3>

              <p>
                Risk information supports
                inspection and response.
              </p>
            </div>

          </div>

        </div>


        {/* Technology */}
        <div className="technology-section">

          <div className="section-heading">
            <span>03</span>
            CORE SYSTEM COMPONENTS
          </div>

          <div className="technology-grid">

            <div className="technology-card">
              <div className="technology-number">
                CV
              </div>

              <div>
                <h3>YOLOv8</h3>
                <p>
                  Computer vision detection engine
                  for tree and hazard identification.
                </p>
              </div>

              <span className="tech-status">
                ACTIVE
              </span>
            </div>


            <div className="technology-card">
              <div className="technology-number">
                TR
              </div>

              <div>
                <h3>ByteTrack</h3>
                <p>
                  Multi-object tracking for persistent
                  tree identification and counting.
                </p>
              </div>

              <span className="tech-status">
                ACTIVE
              </span>
            </div>


            <div className="technology-card">
              <div className="technology-number">
                RM
              </div>

              <div>
                <h3>Risk Engine</h3>
                <p>
                  Municipal risk assessment based on
                  detected conditions and environment.
                </p>
              </div>

              <span className="tech-status">
                ACTIVE
              </span>
            </div>

          </div>

        </div>


        {/* Enter Control Center */}
        <div className="control-entry">

          <div className="entry-information">
            <div className="entry-status">
              <span />
              AUTHENTICATED SESSION
            </div>

            <h2>
              Ready to enter the
              <strong> Control Center?</strong>
            </h2>

            <p>
              Access live monitoring, tree records, alerts,
              environmental conditions and system controls.
            </p>
          </div>

          <button
            className="control-button"
            onClick={onEnterControlCenter}
          >
            <span>ENTER CONTROL CENTER</span>
            <strong>→</strong>
          </button>

        </div>

      </section>


      {/* Footer */}
      <footer className="about-footer">

        <span>
          ARBORVISION MUNICIPAL SAFETY SYSTEM
        </span>

        <span>
          SECURE ENVIRONMENT
        </span>

        <span>
          v1.0
        </span>

      </footer>

    </main>
  );
}

export default About;
