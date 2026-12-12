
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">

      <div className="footer-container">

        {/* Brand */}
        <div className="footer-brand">
          <h2>afterUniversity</h2>

          <p>
            Your all-in-one platform for students to find
            part-time jobs, discover events, buy & sell
            items, and find rooms to rent near campus.
          </p>

          <div className="social-icons">
            <span>f</span>
            <span>𝕏</span>
            <span>G</span>
            <span>◎</span>
            <span>in</span>
          </div>
        </div>

        {/* Company */}
        <div className="footer-column">
          <h3>Company</h3>

          <a href="/">Home</a>
          <a href="/about">About</a>
          <a href="/services">Services</a>
          <a href="/contact">Contact</a>
          <a href="/blogs">Blogs</a>
        </div>

        {/* Contact */}
        <div className="footer-column">
          <h3>Get In Touch</h3>

          <p>
            Clarendon Place, Woodhouse,
            <br />
            Leeds, United Kingdom
          </p>

          <p>info@afteruniversity.co.uk</p>
        </div>

      </div>

      <div className="footer-bottom">
        Copyright © 2026 afteruniversity.co.uk | Powered by
        afteruniversity.co.uk
      </div>

    </footer>
  );
}

export default Footer;