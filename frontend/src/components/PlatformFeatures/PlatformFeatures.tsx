import "./PlatformFeatures.css";

function PlatformFeatures() {
  return (
    <section className="features-section">
      <div className="features-heading">
        <h2>How can we help you?</h2>

        <p>
          Whether you’re looking for work, want to rent or list a room,
          promote your event, or sell pre-loved items — we’ve got you covered.
        </p>
      </div>

      <div className="features-grid">

        <div className="feature-card">
          <div className="feature-icon">✎</div>

          <h3>Jobs</h3>

          <p>
            Browse part-time and flexible roles perfect for students —
            both on and off campus.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">▣</div>

          <h3>Events</h3>

          <p>
            Find nearby events, workshops, and socials happening around
            your university.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">➤</div>

          <h3>Marketplace</h3>

          <p>
            Buy and sell second-hand books, clothes, and student essentials
            easily.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">♧</div>

          <h3>Lettings</h3>

          <p>
            Discover affordable rooms, or list your spare room for rent —
            made for students.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">●</div>

          <h3>Support</h3>

          <p>
            Get help with applications, housing, and university life with
            our student resources.
          </p>
        </div>

      </div>
    </section>
  );
}

export default PlatformFeatures;