import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, ApiError } from "../../api/client";
import MarketplaceCard from "../../components/MarketplaceCard/MarketplaceCard";
import type { MarketplaceListResponse, MarketplaceItem } from "../../api/types";
import "./MarketplaceBuyingPage.css";

function MarketplaceBuyingPage() {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchItems = async () => {
      try {
        const data = await apiFetch<MarketplaceListResponse>("/marketplace");
        if (!cancelled) {
          setItems(data.items.filter((item) => !item.isSold));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Could not load items.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchItems();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <main className="marketplace-page">
        <p className="loading-text">Loading items...</p>
      </main>
    );
  }

  if (error && items.length === 0) {
    return (
      <main className="marketplace-page">
        <div className="error-state">
          <p>{error}</p>
          <Link to="/marketplace" className="back-link">Back to marketplace</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="marketplace-page">
      <section className="marketplace-heading">
        <p className="marketplace-eyebrow">BUYING</p>
        <h1>Items for sale</h1>
        <p>Browse items available near you.</p>
      </section>

      <section className="marketplace-grid">
        {items.length === 0 ? (
          <p className="marketplace-empty">No items available for sale yet.</p>
        ) : (
          items.map((item) => (
            <Link to={`/marketplace/item/${item._id}`} key={item._id} className="item-link">
              <MarketplaceCard item={item} />
            </Link>
          ))
        )}
      </section>
    </main>
  );
}

export default MarketplaceBuyingPage;
