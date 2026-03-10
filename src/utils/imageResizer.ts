/**
 * Image resizing utility for automatically compressing images to meet size requirements
 */

export interface ResizeOptions {
  maxSizeKB?: number;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  outputFormat?: 'jpeg' | 'png' | 'webp';
}

/**
 * Resizes and compresses an image file to meet the specified constraints
 * @param file - The original image file
 * @param options - Resize options
 * @returns Promise<File> - The resized image file
 */
export const resizeImage = async (
  file: File,
  options: ResizeOptions = {}
): Promise<File> => {
  const {
    maxSizeKB = 250,
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.8,
    outputFormat = 'jpeg'
  } = options;

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    if (!ctx) {
      reject(new Error('Could not get canvas context'));
      return;
    }

    img.onload = () => {
      try {
        // Calculate new dimensions while maintaining aspect ratio
        let { width, height } = calculateDimensions(
          img.width,
          img.height,
          maxWidth,
          maxHeight
        );

        canvas.width = width;
        canvas.height = height;

        // Draw the image on canvas with new dimensions
        ctx.drawImage(img, 0, 0, width, height);

        // Start with the specified quality and reduce if needed
        let currentQuality = quality;
        const minQuality = 0.1;
        const qualityStep = 0.1;

        const tryCompress = () => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to create blob from canvas'));
                return;
              }

              const sizeKB = blob.size / 1024;

              if (sizeKB <= maxSizeKB || currentQuality <= minQuality) {
                // Size is acceptable or we've reached minimum quality
                const resizedFile = new File(
                  [blob],
                  generateFileName(file.name, outputFormat),
                  {
                    type: blob.type,
                    lastModified: Date.now()
                  }
                );
                resolve(resizedFile);
              } else {
                // Reduce quality and try again
                currentQuality = Math.max(minQuality, currentQuality - qualityStep);
                
                // If we're still too large and quality is at minimum, reduce dimensions
                if (currentQuality === minQuality && sizeKB > maxSizeKB) {
                  const scaleFactor = Math.sqrt(maxSizeKB / sizeKB);
                  width = Math.floor(width * scaleFactor);
                  height = Math.floor(height * scaleFactor);
                  
                  canvas.width = width;
                  canvas.height = height;
                  ctx.drawImage(img, 0, 0, width, height);
                  currentQuality = quality; // Reset quality for new dimensions
                }
                
                tryCompress();
              }
            },
            `image/${outputFormat}`,
            currentQuality
          );
        };

        tryCompress();
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    // Load the image
    img.src = URL.createObjectURL(file);
  });
};

/**
 * Calculate new image dimensions while maintaining aspect ratio
 */
const calculateDimensions = (
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } => {
  let width = originalWidth;
  let height = originalHeight;

  // Calculate scale factor to fit within max dimensions
  const widthScale = maxWidth / originalWidth;
  const heightScale = maxHeight / originalHeight;
  const scale = Math.min(widthScale, heightScale, 1); // Don't upscale

  width = Math.floor(originalWidth * scale);
  height = Math.floor(originalHeight * scale);

  return { width, height };
};

/**
 * Generate a new filename with the appropriate extension
 */
const generateFileName = (originalName: string, format: string): string => {
  const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
  const extension = format === 'jpeg' ? 'jpg' : format;
  return `${nameWithoutExt}_resized.${extension}`;
};

/**
 * Check if a file is an image and can be processed
 */
export const isProcessableImage = (file: File): boolean => {
  const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  return supportedTypes.includes(file.type);
};

/**
 * Get the size of a file in KB
 */
export const getFileSizeKB = (file: File): number => {
  return file.size / 1024;
};