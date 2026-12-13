import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import "./MarketplaceSellingPage.css";

function MarketplaceSellingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState<"new" | "like-new" | "good" | "fair">("good");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([""]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newImage, setNewImage] = useState("");

  if (!user) {
    return (
      <main className="marketplace-page">
        <section className="marketplace-heading">
          <h1>Create a listing</h1>
          <p>
            <Link to="/login" className="login-link">Log in</Link> to create a listing.
          </p>
        </section>
      </main>
    );
  }

  const handleAddImage = () => {
    if (newImage.trim()) {
      setImages((prev) => [...prev, newImage.trim()]);
      setNewImage("");
    }
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim() || !description.trim() || !price || !category.trim() || !location.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError("Price must be a valid non-negative number.");
      return;
    }
    setIsSubmitting(true);
    try {
      await apiFetch(
        "/marketplace",
        {
          method: "POST",
          body: {
            title: title.trim(),
            description: description.trim(),
            price: priceNum,
            category: category.trim(),
            condition,
            images: images.filter((img) => typeof img === "string" && img.trim().length > 0),
            location: location.trim(),
            seller: user.id,
          },
        }
      );
      setSuccess("Listing created successfully.");
      setTimeout(() => navigate("/marketplace"), 1500);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Could not create listing.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="marketplace-page">
      <section className="marketplace-heading">
        <p className="marketplace-eyebrow">SELLING</p>
        <h1>Create a listing</h1>
        <p>List an item for sale on the marketplace.</p>
      </section>

      <section className="create-listing-card">
        {error && (
          <div className="listing-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="listing-success" role="status">
            <p>{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="listing-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="price">Price (£) *</label>
              <input
                id="price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <input
                id="category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSubmitting}
                required
                placeholder="Electronics, Books, Furniture..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="condition">Condition *</label>
              <select
                id="condition"
                value={condition}
                onChange={(e) =>
                  setCondition(e.target.value as "new" | "like-new" | "good" | "fair")
                }
                disabled={isSubmitting}
                required
              >
                <option value="new">New</option>
                <option value="like-new">Like new</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              rows={5}
              required
            />
          </div>

          <div className="form-group">
            <label>Images</label>
            <p className="form-hint">
              Image upload is not implemented yet. Paste image URLs instead.
              {/* TODO(backend): image upload */}
            </p>
            {images.map((img, idx) => (
              <div key={idx} className="image-row">
                <input
                  type="url"
                  value={img}
                  onChange={(e) => {
                    const next = [...images];
                    next[idx] = e.target.value;
                    setImages(next);
                  }}
                  placeholder="https://..."
                />
                <button
                  type="button"
                  className="remove-image-btn"
                  onClick={() => handleRemoveImage(idx)}
                  disabled={images.length <= 1}
                >
                  ✕
                </button>
              </div>
            ))}
            <div className="add-image-row">
              <input
                type="url"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                placeholder="Add another image URL..."
              />
              <button type="button" className="add-image-btn" onClick={handleAddImage}>
                + Add image
              </button>
            </div>
          </div>

          {error && (
            <div className="listing-error" role="alert">
              <p>{error}</p>
            </div>
          )}

          <div className="listing-actions">
            <button type="submit" className="primary-btn" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create listing"}
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => navigate("/marketplace")}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default MarketplaceSellingPage;
