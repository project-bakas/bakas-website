import React from 'react';

function ArtworkCard({ artwork }) {
  return (
    <div className="artwork-card">
      {/* Baybayin Calligraphy Display */}
      <div className="baybayin-preview">
        {artwork.baybayinText}
      </div>

      {/* Spoken Tagalog Phrase & Timestamp */}
      <div>
        <p className="tagalog-text">"{artwork.tagalogPhrase}"</p>
        <span className="artwork-meta">Created: {artwork.createdAt}</span>
      </div>
    </div>
  );
}

export default ArtworkCard;