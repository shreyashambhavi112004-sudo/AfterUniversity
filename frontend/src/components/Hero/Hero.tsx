import { Link } from "react-router-dom";
import "./Hero.css";
import heroImage from "../../assets/hero.jpg";

function Hero() {
  return (
    <section className="hero">

      <div className="hero-content">

        <p className="hero-label">
          YOUR NEXT CHAPTER STARTS HERE
        </p>

        <h1>
          Everything you need
          <br />
          <span>after university.</span>
        </h1>

        <p className="hero-description">
          Find jobs, discover your next home, explore events,
          and connect with opportunities built for life after university.
        </p>

        <div className="hero-buttons">
          <Link
            to="/jobs"
            className="hero-button primary-button"
          >
            Explore opportunities
          </Link>

          <Link
            to="/marketplace"
            className="hero-button secondary-button"
          >
            Explore marketplace
          </Link>
        </div>

        <div className="hero-stats">

          <div className="hero-stat">
            <strong>Jobs</strong>
            <span>Find your next role</span>
          </div>

          <div className="hero-stat">
            <strong>Homes</strong>
            <span>Find your next place</span>
          </div>

          <div className="hero-stat">
            <strong>Community</strong>
            <span>Meet and connect</span>
          </div>

        </div>

      </div>

      <div className="hero-visual">
        <img
          src={heroImage}
          alt="Students collaborating together"
          className="hero-image"
        />
      </div>

    </section>
  );
}

export default Hero;