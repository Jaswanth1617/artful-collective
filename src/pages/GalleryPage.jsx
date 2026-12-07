import { useEffect, useState } from 'react';
import { galleryItems } from '../data/gallery';
import { useRevealObserver } from '../hooks/useRevealObserver';

export default function GalleryPage() {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useRevealObserver('gallery');

  const isLightboxOpen = lightboxIndex !== null;
  const activeItem = isLightboxOpen ? galleryItems[lightboxIndex] : null;

  useEffect(() => {
    document.body.style.overflow = isLightboxOpen ? 'hidden' : '';

    const handleKeyDown = (e) => {
      if (!isLightboxOpen) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length);
      }
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev + 1) % galleryItems.length);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen]);

  return (
    <>
      <section className="gallery-hero">
        <div className="container">
          <div className="hero-top-info">
            <span className="section-tag reveal-item">VISUAL ARCHIVE</span>
            <h1 className="section-title reveal-item" style={{ marginBottom: '1rem' }}>
              Gallery of <span className="italic-serif">Artistic Practice</span>
            </h1>
            <p
              className="section-desc reveal-item"
              style={{ maxWidth: '800px', fontSize: '1.15rem', color: 'var(--color-text-muted)' }}
            >
              A comprehensive visual record of performances, workshops, community initiatives, traditional art
              disciplines, and movement practices nurtured across Tamil Nadu.
            </p>
          </div>
        </div>
      </section>

      <section className="gallery-section">
        <div className="container">
          <div className="gallery-grid" id="gallery-grid-container">
            {galleryItems.map((item, index) => (
              <div
                key={`${item.src}-${index}`}
                className="gallery-card reveal-item revealed"
                role="button"
                tabIndex={0}
                onClick={() => setLightboxIndex(index)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLightboxIndex(index);
                  }
                }}
              >
                <div className="gallery-img-wrap">
                  <img src={item.src} alt={item.title} className="gallery-img" loading="lazy" />
                </div>
                <div className="gallery-card-info">
                  <h3 className="gallery-card-title">{item.title}</h3>
                  <div className="gallery-card-sub">
                    <span>View Full Photo</span>
                    <span className="gallery-card-view-btn" aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      <div
        className={`gallery-lightbox${isLightboxOpen ? ' active' : ''}`}
        id="gallery-lightbox"
        aria-hidden={!isLightboxOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightboxIndex(null);
        }}
      >
        {activeItem && (
          <div className="lightbox-content-box" role="dialog" aria-modal="true" aria-label={activeItem.title}>
            <button
              type="button"
              className="lightbox-close-btn"
              id="lightbox-close"
              aria-label="Close Lightbox"
              onClick={() => setLightboxIndex(null)}
            >
              &times;
            </button>

            <button
              type="button"
              className="lightbox-nav-btn lightbox-prev"
              id="lightbox-prev"
              aria-label="Previous Image"
              onClick={() => setLightboxIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length)}
            >
              &#8249;
            </button>

            <div className="lightbox-img-wrap">
              <img src={activeItem.src} alt={activeItem.title} id="lightbox-img" className="lightbox-img" />
            </div>

            <button
              type="button"
              className="lightbox-nav-btn lightbox-next"
              id="lightbox-next"
              aria-label="Next Image"
              onClick={() => setLightboxIndex((prev) => (prev + 1) % galleryItems.length)}
            >
              &#8250;
            </button>

            <div className="lightbox-caption-bar">
              <h3 className="lightbox-title" id="lightbox-title">
                {activeItem.title}
              </h3>
              <div className="lightbox-details">
                <span id="lightbox-category" className="badge">
                  {activeItem.categoryLabel}
                </span>
                <span>•</span>
                <span id="lightbox-counter">
                  {lightboxIndex + 1} of {galleryItems.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
