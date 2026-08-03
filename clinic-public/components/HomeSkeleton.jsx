// Mirrors the real hero + featured-doctors markup (same classes, same grid)
// so swapping in the loaded content doesn't shift anything on screen.
export default function HomeSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="hero-collage">
        <div className="hero-collage-item hero-collage-item-1 skel-block" />
        <div className="hero-collage-item hero-collage-item-2 skel-block" />
        <div className="hero-collage-item hero-collage-item-3 skel-block" />
      </div>

      <section className="hero container">
        <div className="hero-grid">
          <div>
            <span className="skel-block skel-eyebrow" />
            <span className="skel-block skel-line skel-line-lg" style={{ width: "85%" }} />
            <span className="skel-block skel-line skel-line-lg" style={{ width: "55%" }} />
            <span className="skel-block skel-line" style={{ width: "92%" }} />
            <span className="skel-block skel-line" style={{ width: "70%" }} />
            <div className="hero-actions">
              <span className="skel-block skel-btn" />
              <span className="skel-block skel-btn" />
            </div>
          </div>
          <div className="hero-card">
            <div className="hero-card-title">
              <span className="skel-block skel-line" style={{ width: 140, margin: 0 }} />
            </div>
            {[0, 1, 2].map((i) => (
              <div className="hero-slot-row" key={i}>
                <div className="hero-doc">
                  <span className="skel-block skel-avatar" />
                  <div>
                    <span className="skel-block skel-line" style={{ width: 110, margin: 0 }} />
                    <span className="skel-block skel-line" style={{ width: 80, marginTop: 6 }} />
                  </div>
                </div>
                <span className="skel-block skel-pill" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="feature-slider">
          <div className="feature-slide">
            <span className="skel-block feature-photo" />
            <div className="feature-info">
              <span className="skel-block skel-pill" style={{ width: 90 }} />
              <span
                className="skel-block skel-line skel-line-lg"
                style={{ width: "60%", marginTop: 14 }}
              />
              <span className="skel-block skel-line" style={{ width: "95%" }} />
              <span className="skel-block skel-line" style={{ width: "80%" }} />
              <div className="feature-actions">
                <span className="skel-block skel-btn" />
                <span className="skel-block skel-btn" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
