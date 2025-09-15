import React, { useState, useEffect } from 'react';
import { cn } from '../../lib/utils';

type OptimizedImageProps = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fallback?: React.ReactNode;
  onLoad?: () => void;
  onError?: () => void;
  lazy?: boolean;
  placeholder?: string;
};

/**
 * OptimizedImage component for efficient image loading and display
 * - Supports lazy loading
 * - Provides fallback for loading and error states
 * - Handles image dimensions and aspect ratio
 * - Uses modern loading techniques
 */
const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  className,
  fallback,
  onLoad,
  onError,
  lazy = true,
  placeholder = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjFmMSIvPjwvc3ZnPg==',
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [imgSrc, setImgSrc] = useState(lazy ? placeholder : src);

  useEffect(() => {
    // Reset states when src changes
    if (src !== imgSrc && !lazy) {
      setImgSrc(src);
      setIsLoaded(false);
      setHasError(false);
    }
  }, [src, imgSrc, lazy]);

  useEffect(() => {
    if (lazy && !isLoaded && !hasError) {
      // Create an observer for lazy loading
      const imgElement = document.getElementById(`img-${src.replace(/[^a-zA-Z0-9]/g, '-')}`);
      
      if (!imgElement) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setImgSrc(src);
              observer.disconnect();
            }
          });
        },
        { rootMargin: '200px' } // Start loading when image is within 200px of viewport
      );

      observer.observe(imgElement);
      return () => observer.disconnect();
    }
  }, [src, lazy, isLoaded, hasError]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setHasError(true);
    onError?.();
  };

  // Generate a unique ID for the image based on src
  const imgId = `img-${src.replace(/[^a-zA-Z0-9]/g, '-')}`;

  return (
    <div
      className={cn(
        'relative overflow-hidden',
        className
      )}
      style={{
        width: width ? `${width}px` : '100%',
        height: height ? `${height}px` : 'auto',
      }}
    >
      {/* Placeholder/Loading state */}
      {!isLoaded && !hasError && (
        <div
          className="absolute inset-0 bg-gray-100 dark:bg-gray-800 animate-pulse"
          style={{
            width: width ? `${width}px` : '100%',
            height: height ? `${height}px` : '100%',
          }}
        />
      )}

      {/* Error state */}
      {hasError && fallback ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {fallback}
        </div>
      ) : null}

      {/* Image */}
      <img
        id={imgId}
        src={imgSrc}
        alt={alt}
        width={width}
        height={height}
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'transition-opacity duration-300',
          isLoaded ? 'opacity-100' : 'opacity-0',
          hasError ? 'hidden' : 'block'
        )}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
      />
    </div>
  );
};

export default OptimizedImage;