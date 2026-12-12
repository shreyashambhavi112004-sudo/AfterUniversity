import { useState } from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [marketplaceOpen, setMarketplaceOpen] = useState(false);

  const closeMenu = () => {
    setIsMenuOpen(false);
    setMarketplaceOpen(false);
  };

  return (
    <nav className="navbar">
      {/* Logo */}
      <Link to="/" className="logo-container" onClick={closeMenu}>
        <div className="logo-icon">a/</div>

        <h2 className="logo-text">afterUniversity</h2>
      </Link>

      {/* Hamburger button */}
      <button
        className="hamburger"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle navigation menu"
        aria-expanded={isMenuOpen}
      >
        ☰
      </button>

      {/* Navigation links */}
      <div className={`nav-links ${isMenuOpen ? "open" : ""}`}>
        <Link to="/" onClick={closeMenu}>
          Home
        </Link>

        <Link to="/jobs" onClick={closeMenu}>
          Jobs
        </Link>

        {/* Marketplace dropdown */}
        <div className="marketplace-menu">
          <button
            className="marketplace-button"
            onClick={() => setMarketplaceOpen(!marketplaceOpen)}
            aria-expanded={marketplaceOpen}
          >
            Marketplace ▾
          </button>

          {marketplaceOpen && (
            <div className="marketplace-dropdown">
              <Link to="/marketplace" onClick={closeMenu}>
                Marketplace Home
              </Link>

              <Link to="/marketplace/buying" onClick={closeMenu}>
                Buying
              </Link>

              <Link to="/marketplace/selling" onClick={closeMenu}>
                Selling
              </Link>

              <Link to="/marketplace/lettings" onClick={closeMenu}>
                Lettings
              </Link>
            </div>
          )}
        </div>

        <Link to="/events" onClick={closeMenu}>
          Events
        </Link>

        <Link to="/blogs" onClick={closeMenu}>
          Blogs
        </Link>

        <Link to="/login" onClick={closeMenu}>
          Login
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;