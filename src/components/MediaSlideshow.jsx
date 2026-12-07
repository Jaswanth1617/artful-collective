import { useEffect, useState } from 'react';

export default function MediaSlideshow({ media = [], title, galleryTitle = 'Photos & Media' }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    setCurrentIndex(0);
  }, [title, media.length]);

  const currentItem = media[currentIndex] || media[0];

  useEffect(() => {
    if (!currentItem || media.length <= 1 || isHovered) return undefined;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    if (currentItem.type === 'video') {
      // Video advances on its own onEnded event
      return undefined;
    }

    const timer = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % media.length);
    }, 2000);

    return () => clearTimeout(timer);
  }, [currentIndex, currentItem, media.length, isHovered]);

  if (!currentItem) return null;

  const handleVideoEnded = () => {
    if (!isHovered && media.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % media.length);
    }
  };

  return (
    <div
      className="workshop-detail-left-col"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="workshop-detail-image-wrapper">
        {currentItem.type === 'video' ? (
          <video
            key={currentItem.src}
            autoPlay
            playsInline
            controls
            muted
            className="workshop-detail-image"
            id="main-event-img"
            onEnded={handleVideoEnded}
          >
            <source src={currentItem.src} type="video/mp4" />
          </video>
        ) : (
          <img
            src={currentItem.src}
            alt={currentItem.label || title}
            className="workshop-detail-image"
            id="main-event-img"
          />
        )}
      </div>

      {media.length > 1 && (
        <div className="event-gallery-wrapper">
          <h4 className="event-gallery-title">{galleryTitle}</h4>
          <div className="event-gallery-grid">
            {media.map((item, idx) => (
              <button
                key={`${item.src}-${idx}`}
                type="button"
                title={item.label || `${title} media ${idx + 1}`}
                className={`event-gallery-thumb${idx === currentIndex ? ' active' : ''}`}
                onClick={() => setCurrentIndex(idx)}
              >
                <img
                  src={item.type === 'video' ? item.poster : item.src}
                  alt={item.label || `${title} preview ${idx + 1}`}
                />
                {item.type === 'video' && <span className="video-thumb-badge">VIDEO</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
