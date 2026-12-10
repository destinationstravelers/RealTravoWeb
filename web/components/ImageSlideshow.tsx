"use client";

import { useRef, useState } from "react";
import Icon from "./Icon";

export default function ImageSlideshow({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const photos = images.length ? images : ["/realtravo-logo.png"];
  const select = (next: number) => {
    setIndex((next + photos.length) % photos.length);
  };

  return (
    <div
      aria-label={`${title} photos`}
      aria-roledescription="carousel"
      className="listing-slideshow"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") select(index - 1);
        if (event.key === "ArrowRight") select(index + 1);
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (start === null) return;
        const delta = event.changedTouches[0].clientX - start;
        if (Math.abs(delta) > 40) select(index + (delta < 0 ? 1 : -1));
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      role="group"
      tabIndex={0}
    >
      <img
        alt={`${title} photo ${index + 1}`}
        className="slideshow-image"
        key={photos[index]}
        src={photos[index]}
      />
      {photos.length > 1 && (
        <>
          <button
            aria-label="Previous photo"
            className="slideshow-control previous"
            onClick={() => select(index - 1)}
            type="button"
          >
            <Icon name="chevron-left" />
          </button>
          <button
            aria-label="Next photo"
            className="slideshow-control next"
            onClick={() => select(index + 1)}
            type="button"
          >
            <Icon name="chevron-right" />
          </button>
          <span aria-live="polite" className="slideshow-counter">
            {index + 1} / {photos.length}
          </span>
          <div aria-label="Choose a photo" className="slideshow-dots">
            {photos.map((photo, photoIndex) => (
              <button
                aria-label={`Show photo ${photoIndex + 1}`}
                aria-pressed={photoIndex === index}
                className={photoIndex === index ? "active" : ""}
                key={`${photo}-${photoIndex}`}
                onClick={() => select(photoIndex)}
                type="button"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
