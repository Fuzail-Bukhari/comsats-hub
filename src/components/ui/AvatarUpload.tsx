import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { resizeImage } from '../../utils/imageResizer';
import { isValidImageFile, isValidFileSize } from '../../utils/validation';
import { FaUserCircle, FaCamera } from 'react-icons/fa';

interface AvatarUploadProps {
  currentUrl?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  onSelect: (file: File | null) => void;
}

/**
 * Upload an avatar file to Supabase storage and return the public URL.
 * Does NOT update the profiles table — the caller should include
 * avatar_url in their own save payload.
 */
export async function uploadAvatarFile(
  userId: string,
  file: File,
  currentUrl?: string,
): Promise<string> {
  const resized = await resizeImage(file, {
    maxWidth: 512,
    maxHeight: 512,
    maxSizeKB: 200,
    quality: 0.85,
    outputFormat: 'jpeg',
  });

  const fileName = `${userId}-${Date.now()}.jpg`;

  // Delete old avatar if it lives in our storage bucket
  if (currentUrl) {
    const match = currentUrl.match(/\/avatars\/(.+)$/);
    if (match) {
      await supabase.storage.from('avatars').remove([match[1]]).catch(() => {});
    }
  }

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, resized, { upsert: true });

  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from('avatars')
    .getPublicUrl(fileName);

  return publicUrl;
}

const sizeClasses = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
};

const AvatarUpload: React.FC<AvatarUploadProps> = ({
  currentUrl,
  name = 'User',
  size = 'md',
  onSelect,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Revoke object URL on unmount or when preview changes
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!isValidImageFile(file)) {
      setError('Please select a JPG, PNG or GIF image.');
      return;
    }

    if (!isValidFileSize(file, 5)) {
      setError('Image must be under 5 MB.');
      return;
    }

    // Revoke old preview
    if (preview) URL.revokeObjectURL(preview);

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    onSelect(file);

    // Reset the input so the same file can be re-selected
    if (fileRef.current) fileRef.current.value = '';
  };

  const displayUrl = preview || currentUrl;

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Avatar + overlay */}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className={`relative ${sizeClasses[size]} rounded-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={name}
            className={`${sizeClasses[size]} rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg`}
          />
        ) : (
          <div className={`${sizeClasses[size]} rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center border-4 border-white dark:border-gray-800 shadow-lg`}>
            <FaUserCircle className="text-indigo-400 dark:text-indigo-300 text-4xl" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <FaCamera className="h-4 w-4 text-white" />
        </div>
      </button>

      <span className="text-xs text-text-secondary">
        {preview ? 'Image selected' : 'Click to change'}
      </span>

      {error && (
        <p className="text-xs text-red-500 dark:text-red-400 text-center max-w-[200px]">{error}</p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
};

export default AvatarUpload;
