import "./MarketplaceCard.css";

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

interface MarketplaceCardProps {
  item: MarketplaceItem;
}

const MarketplaceCard = ({
  item,
}: MarketplaceCardProps) => {
  return (
    <article className="marketplace-card">
      <div className="marketplace-card-image">
        {item.images.length > 0 ? (
          <img
            src={item.images[0]}
            alt={item.title}
          />
        ) : (
          <span>No image</span>
        )}
      </div>

      <div className="marketplace-card-content">
        <p className="marketplace-card-category">
          {item.category}
        </p>

        <h2>{item.title}</h2>

        <p className="marketplace-card-price">
          £{item.price}
        </p>

        <p className="marketplace-card-location">
          {item.location}
        </p>

        <p className="marketplace-card-condition">
          {item.condition}
        </p>

        {item.isSold && (
          <span className="sold-badge">
            Sold
          </span>
        )}
      </div>
    </article>
  );
};

export default MarketplaceCard;