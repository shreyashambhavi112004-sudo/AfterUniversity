import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import MarketplaceCard from "../components/MarketplaceCard/MarketplaceCard";
import { apiFetch, ApiError } from "../api/client";
import type { MarketplaceListResponse, MarketplaceItem } from "../api/types";
import "./Marketplace.css";

const CATEGORIES = [
  "Electronics",
  "Books",
  "Furniture",
  "Clothing",
];

const MarketplacePage = () => {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [pendingSearch, setPendingSearch] = useState("");

  const fetchItems = async (search?: string, location?: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (location) params.set("location", location);
      const query = params.toString();
      const data = await apiFetch<MarketplaceListResponse>(
        `/marketplace/search${query ? `?${query}` : ""}`
      );
      setItems(data.items);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Unable to load marketplace items");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPendingSearch(searchQuery);
    fetchItems(searchQuery || undefined);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    // Filter by category on the client (per the task)
    if (category) {
      setItems(items.filter((item) => item.category === category));
    } else {
      // Reset to full list; re-fetch to be safe
      fetchItems(pendingSearch || undefined);
    }
  };

  if (loading && items.length === 0) {
    return (
      <main className="marketplace-page">
        <p className="marketplace-loading">Loading marketplace...</p>
      </main>
    );
  }

  if (error && items.length === 0 && !loading) {
    return (
      <main className="marketplace-page">
        <p className="marketplace-error">{error}</p>
      </main>
    );
  }

  return (
    <main className="marketplace-page">
      <section className="marketplace-heading">
        <p className="marketplace-eyebrow">
          AFTER UNIVERSITY MARKETPLACE
        </p>

        <h1>Find what you need.</h1>

        <p>
          Buy and sell useful items with students around you.
        </p>
      </section>

      <section className="marketplace-toolbar">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="search-button">
            Search
          </button>
        </form>

        <select
          value={selectedCategory}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="category-select"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </section>

      <section className="marketplace-grid">
        {items.length === 0 && !loading ? (
          <p>No items available yet.</p>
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
};

export default MarketplacePage;