import React from 'react';
import ArtworkCard from './ArtworkCard';

function ArtworkGrid({ artworks }) {
  // Show a friendly message if there are no artworks yet
  if (!artworks || artworks.length === 0) {
    return <p style={{ textAlign: 'center' }}>No calligraphy artworks found yet.</p>;
  }

  return (
    <div className="artwork-grid">
      {artworks.map((item) => (
        <ArtworkCard key={item.id} artwork={item} />
      ))}
    </div>
  );
}

export default ArtworkGrid;