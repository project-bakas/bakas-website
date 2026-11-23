import React, { useState, useEffect } from 'react';
import ArtworkGrid from '../components/gallery/ArtworkGrid';
import { fetchPublicGallery } from '../services/api';
import '../assets/styles/global.css';

// Fallback sample items while server/controllers/galleryController.js is in progress
const FALLBACK_ARTWORKS = [
  {
    id: 1,
    tagalogPhrase: 'Mabuhay ang Biñan',
    baybayinText: 'ᜋᜊᜓᜑᜌ᜔ ᜀᜅ᜔ ᜊᜒᜈ᜔ᜌᜈ᜔',
    createdAt: 'Today, 2:15 PM',
  },
  {
    id: 2,
    tagalogPhrase: 'Salamat sa pagbisita',
    baybayinText: 'ᜐᜎᜋᜆ᜔ ᜐ ᜉᜄ᜔ᜊᜒᜐᜒᜆ',
    createdAt: 'Today, 2:30 PM',
  },
  {
    id: 3,
    tagalogPhrase: 'Wikang Tagalog',
    baybayinText: 'ᜏᜒᜃᜅ᜔ ᜆᜄᜎᜓᜄ᜔',
    createdAt: 'Today, 3:05 PM',
  },
];

function PublicGalleryPage() {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGallery() {
      try {
        const data = await fetchPublicGallery();
        setArtworks(data);
      } catch (error) {
        // Uses sample data automatically until the backend route is finished
        setArtworks(FALLBACK_ARTWORKS);
      } finally {
        setLoading(false);
      }
    }

    loadGallery();
  }, []);

  return (
    <main className="gallery-shell">
      <header className="gallery-header">
        <h1>BAKAS Public Digital Gallery</h1>
        <p>Spoken Tagalog-to-Baybayin Calligraphy Archive — PUP Biñan Campus Library</p>
      </header>

      {loading ? (
        <p style={{ textAlign: 'center' }}>Loading gallery...</p>
      ) : (
        <ArtworkGrid artworks={artworks} />
      )}
    </main>
  );
}

export default PublicGalleryPage;