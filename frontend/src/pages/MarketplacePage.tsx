import { useEffect, useState } from "react";
import MarketplaceCard from "../components/MarketplaceCard/MarketplaceCard";
import "./Marketplace.css";

interface MarketplaceItem {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  images: string[];
  location: string;
  isSold: boolean;
}

const MarketplacePage = () => {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/marketplace"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch marketplace items");
        }

        const data = await response.json();

        setItems(data.items);
      } catch (error) {
        console.error(error);
        setError("Unable to load marketplace items");
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  if (loading) {
    return <p>Loading marketplace...</p>;
  }

  if (error) {
    return <p>{error}</p>;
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
        <input
          type="text"
          placeholder="Search items..."
        />

        <select defaultValue="">
          <option value="">All categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Books">Books</option>
          <option value="Furniture">Furniture</option>
          <option value="Clothing">Clothing</option>
        </select>
      </section>

      <section className="marketplace-grid">
        {items.length === 0 ? (
          <p>No items available yet.</p>
        ) : (
          items.map((item) => (
            <MarketplaceCard
              key={item._id}
              item={item}
            />
          ))
        )}
      </section>
    </main>
  );
};

export default MarketplacePage;