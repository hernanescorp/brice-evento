import ArtworkCard from "./ArtworkCard";

function ArtworkGrid({ artworks, limit, renderActions, prioritizeFirst = false }) {
  const visibleArtworks = limit ? artworks.slice(0, limit) : artworks;

  return (
    <div className="artwork-grid">
      {visibleArtworks.map((artwork, index) => (
        <ArtworkCard
          key={artwork.id}
          artwork={artwork}
          actions={renderActions?.(artwork)}
          priority={prioritizeFirst && index === 0}
        />
      ))}
    </div>
  );
}

export default ArtworkGrid;
