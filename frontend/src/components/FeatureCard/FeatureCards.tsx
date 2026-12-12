import "./FeatureCards.css";

const features = [
  {
    icon: "✎",
    title: "Jobs",
    description:
      "Browse part-time and flexible roles perfect for students — both on and off campus.",
  },
  {
    icon: "▣",
    title: "Events",
    description:
      "Find nearby events, workshops, and socials happening around your university.",
  },
  {
    icon: "➤",
    title: "Marketplace",
    description:
      "Buy and sell second-hand books, clothes, and student essentials easily.",
  },
  {
    icon: "💡",
    title: "Lettings",
    description:
      "Discover affordable rooms, or list your spare room for rent — made for students.",
  },
  {
    icon: "●",
    title: "Support",
    description:
      "Get help with applications, housing, and university life with our student resources.",
  },
];

function FeatureCards() {
  return (
    <section className="features-section">
      <div className="features-container">

        <div className="features-intro">
          <p>
            From finding your next job to discovering events and
            affordable housing, we've got you covered.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature) => (
            <div className="feature-card" key={feature.title}>
              <div className="feature-icon">
                {feature.icon}
              </div>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

export default FeatureCards;