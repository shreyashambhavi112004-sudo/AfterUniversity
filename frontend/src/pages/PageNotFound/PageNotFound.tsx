import { Link } from "react-router-dom";
import "./PageNotFound.css";

function PageNotFound() {
  return (
    <main className="not-found-page">
      <section className="not-found-card">
        <h1>404</h1>
        <p>Page not found.</p>
        <p>
          We couldn't find the page you were looking for.
        </p>
        <Link to="/" className="home-link">
          Back to home
        </Link>
      </section>
    </main>
  );
}

export default PageNotFound;
