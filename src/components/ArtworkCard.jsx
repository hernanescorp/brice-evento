import { useState } from "react";

const sizes = "(max-width: 720px) calc(100vw - 32px), (max-width: 1000px) calc((100vw - 62px) / 2), (max-width: 1480px) calc((100vw - 122px) / 4), 340px";

function ArtworkCard({ artwork, actions, priority }) {
  const [failure, setFailure] = useState(null);
  const isFailed = failure?.image === artwork.image;
  const source = isFailed ? (!failure.fallback && artwork.fallbackImage !== artwork.image ? artwork.fallbackImage : null) : artwork.image;
  const variants = isFailed ? [] : [...new Map((artwork.images ?? []).map((image) => [image.width, image])).values()];
  const dimensions = isFailed ? undefined : artwork.images?.find(({ url }) => url === source);

  return (
    <article id={artwork.slug} className="artwork-card">
      <div className="artwork-image">
        {source ? (
          <img
            src={source}
            srcSet={variants.length > 1 ? variants.map(({ url, width }) => `${url} ${width}w`).join(", ") : undefined}
            sizes={variants.length > 1 ? sizes : undefined}
            width={dimensions?.width}
            height={dimensions?.height}
            alt={artwork.title}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            onError={() => setFailure({ image: artwork.image, fallback: isFailed })}
          />
        ) : (
          <div className={`artwork-placeholder artwork-placeholder-${artwork.tone}`}>
            <span>{artwork.title}</span>
          </div>
        )}

        {artwork.status && (
          <span className={`artwork-status ${artwork.status === "Reservado" ? "is-sold" : ""}`}>
            {artwork.status}
          </span>
        )}
      </div>

      <div className="artwork-information">
        <p>{artwork.category}</p>
        <h3>{artwork.title}</h3>
        {artwork.technique && <span>{artwork.technique}</span>}
        {(artwork.dimensions || artwork.year) && (
          <span>{[artwork.dimensions, artwork.year].filter(Boolean).join(" - ")}</span>
        )}
        {artwork.price && <strong>{artwork.price}</strong>}
        {actions}
      </div>
    </article>
  );
}

export default ArtworkCard;
