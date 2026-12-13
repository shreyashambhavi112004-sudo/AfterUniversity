import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import type { MarketplaceItemResponse, MarketplaceUpdateResponse, MarketplaceItem } from "../../api/types";
import MarketplaceCard from "../../components/MarketplaceCard/MarketplaceCard";
import "./MarketplaceItemPage.css";

function MarketplaceItemPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [fetchedItem, setFetchedItem] = useState<MarketplaceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [, setIsSold] = useState(fetchedItem?.isSold ?? false);
  const [isMarkingSold, setIsMarkingSold] = useState(false);
  const [actionError, setActionError] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    price: "",
    category: "",
    condition: "good",
    location: "",
    images: [""],
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchItem = async () => {
      try {
        const data = await apiFetch<MarketplaceItemResponse>(`/marketplace/${id}`);
        if (!cancelled) {
          setFetchedItem(data.item);
          setIsSold(data.item.isSold);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Item not found.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (id) fetchItem();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (fetchedItem) {
      setEditForm({
        title: fetchedItem.title,
        description: fetchedItem.description,
        price: String(fetchedItem.price),
        category: fetchedItem.category,
        condition: fetchedItem.condition,
        location: fetchedItem.location,
        images: fetchedItem.images.length > 0 ? [...fetchedItem.images] : [""],
      });
    }
  }, [fetchedItem]);

  const isOwner = user?.id === fetchedItem?.seller._id;

  const handleDelete = async () => {
    if (!window.confirm("Delete this listing?")) return;
    setActionError("");
    try {
      await apiFetch(`/marketplace/${id}`, { method: "DELETE" });
      navigate("/marketplace");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not delete.");
    }
  };

  const handleMarkSold = async () => {
    setIsMarkingSold(true);
    setActionError("");
    try {
      const data = await apiFetch<MarketplaceUpdateResponse>(`/marketplace/${id}`, {
        method: "PUT",
        body: { isSold: true },
      });
      setFetchedItem(data.item);
      setIsSold(true);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not mark as sold.");
    } finally {
      setIsMarkingSold(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setActionError("");
    try {
      const body: Record<string, unknown> = {};
      if (editForm.title.trim()) body.title = editForm.title.trim();
      if (editForm.description.trim()) body.description = editForm.description.trim();
      if (editForm.price) body.price = Number(editForm.price);
      if (editForm.category.trim()) body.category = editForm.category.trim();
      if (editForm.condition) body.condition = editForm.condition;
      if (editForm.location.trim()) body.location = editForm.location.trim();
      const images = editForm.images
        .filter((img): img is string => typeof img === "string" && img.trim().length > 0);
      if (images.length > 0) body.images = images;
      await apiFetch<MarketplaceUpdateResponse>(`/marketplace/${id}`, {
        method: "PUT",
        body,
      });
      setEditMode(false);
      // Refresh
      const data = await apiFetch<MarketplaceItemResponse>(`/marketplace/${id}`);
      setFetchedItem(data.item);
      setEditForm({
        title: data.item.title,
        description: data.item.description,
        price: String(data.item.price),
        category: data.item.category,
        condition: data.item.condition,
        location: data.item.location,
        images: data.item.images.length > 0 ? [...data.item.images] : [""],
      });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="marketplace-detail-page">
        <p className="loading-text">Loading item...</p>
      </main>
    );
  }

  if (error || !fetchedItem) {
    return (
      <main className="marketplace-detail-page">
        <div className="not-found">
          <h1>Item not found</h1>
          <p>{error || "We couldn't find that item."}</p>
          <Link to="/marketplace" className="back-link">Back to marketplace</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="marketplace-detail-page">
      <Link to="/marketplace" className="back-link">← Marketplace</Link>

      <section className="item-detail-card">
        <MarketplaceCard item={fetchedItem} />

        <div className="item-detail-info">
          <h1 className="item-detail-title">{fetchedItem.title}</h1>
          <p className="item-detail-seller">
            Sold by <strong>{fetchedItem.seller.name}</strong> ({fetchedItem.seller.email})
          </p>
          <dl className="item-detail-meta">
            <div>
              <dt>Price</dt>
              <dd>£{fetchedItem.price.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{fetchedItem.category}</dd>
            </div>
            <div>
              <dt>Condition</dt>
              <dd>{fetchedItem.condition}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{fetchedItem.location}</dd>
            </div>
          </dl>

          <p className="item-detail-description">{fetchedItem.description}</p>

          {actionError && (
            <div className="item-error" role="alert">{actionError}</div>
          )}
        </div>

        {isOwner && (
          <div className="item-owner-actions">
            {!editMode ? (
              <>
                <button className="owner-btn" onClick={() => setEditMode(true)}>
                  Edit listing
                </button>
                <button className="owner-btn danger" onClick={handleDelete}>
                  Delete listing
                </button>
                {!fetchedItem.isSold && (
                  <button
                    className="owner-btn success"
                    onClick={handleMarkSold}
                    disabled={isMarkingSold}
                  >
                    {isMarkingSold ? "Marking..." : "Mark as sold"}
                  </button>
                )}
              </>
            ) : (
              <form onSubmit={handleSaveEdit} className="edit-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="editTitle">Title</label>
                    <input
                      id="editTitle"
                      value={editForm.title}
                      onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="editPrice">Price</label>
                    <input
                      id="editPrice"
                      type="number"
                      min="0"
                      value={editForm.price}
                      onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="editCategory">Category</label>
                  <input
                    id="editCategory"
                    value={editForm.category}
                    onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editCondition">Condition</label>
                  <select
                    id="editCondition"
                    value={editForm.condition}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        condition: e.target.value as "new" | "like-new" | "good" | "fair",
                      }))
                    }
                  >
                    <option value="new">New</option>
                    <option value="like-new">Like new</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="editLocation">Location</label>
                  <input
                    id="editLocation"
                    value={editForm.location}
                    onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="editDescription">Description</label>
                  <textarea
                    id="editDescription"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, description: e.target.value }))
                    }
                    rows={4}
                  />
                </div>

                <div className="form-group">
                  <label>Images (URLs, one per line)</label>
                  {editForm.images.map((img, idx) => (
                    <input
                      key={idx}
                      type="url"
                      value={img}
                      onChange={(e) => {
                        const next = [...editForm.images];
                        next[idx] = e.target.value;
                        setEditForm((f) => ({ ...f, images: next }));
                      }}
                      placeholder="https://..."
                    />
                  ))}
                  <button
                    type="button"
                    className="add-image-btn"
                    onClick={() => setEditForm((f) => ({ ...f, images: [...f.images, ""] }))}
                  >
                    + Add image URL
                  </button>
                </div>

                {actionError && (
                  <div className="item-error" role="alert">{actionError}</div>
                )}

                <div className="edit-actions">
                  <button type="submit" className="owner-btn success" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    type="button"
                    className="owner-btn"
                    onClick={() => setEditMode(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {!isOwner && user && (
          <p className="item-not-owner">You do not own this listing.</p>
        )}

        {!user && (
          <p className="item-login-hint">
            <Link to="/login">Log in</Link> to manage your listings.
          </p>
        )}
      </section>
    </main>
  );
}

export default MarketplaceItemPage;
