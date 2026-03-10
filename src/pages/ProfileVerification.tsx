import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../components/AuthContext';
import { FaUpload, FaCheckCircle } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import Button from '../components/ui/button';
import { 
  isValidRegistrationNumber, 
  isValidPhoneNumber, 
  isValidImageFile
} from '../utils/validation';
import { resizeImage, isProcessableImage, getFileSizeKB } from '../utils/imageResizer';

// File upload constants
const MAX_FILE_SIZE_KB = 250; // 250KB limit after compression
const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

interface VerificationRequest {
  student_card_path: string; // Changed from student_card_url to student_card_path
  registration_number: string;
  phone_number: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  student_card_url?: string; // Temporary signed URL for display
}

const ProfileVerification: React.FC = () => {
  const { user } = useAuth();
  const [studentCard, setStudentCard] = useState<File | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [verificationRequest, setVerificationRequest] = useState<VerificationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    fetchVerificationRequest();
    fetchUserProfile();
  }, [user?.id]);

  const fetchUserProfile = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('is_verified')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        return;
      }

      if (data) {
        setIsVerified(data.is_verified);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
  };

  const fetchVerificationRequest = async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('verifications')
        .select('student_card_path, registration_number, phone_number, status, rejection_reason')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        // Log error for debugging in development only
        if (import.meta.env.DEV) {
          console.error('Error fetching verification request:', error);
        }
        setError('Failed to fetch verification status: ' + error.message);
        return;
      }

      if (data) {
        // Generate a signed URL for the student card
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from('student-cards')
          .createSignedUrl(data.student_card_path, 60 * 60); // URL valid for 1 hour

        if (signedUrlError) {
          console.error('Error generating signed URL:', signedUrlError);
          setError('Failed to load student card image: ' + signedUrlError.message);
          return;
        }

        setVerificationRequest({
          ...data,
          student_card_url: signedUrlData.signedUrl,
        });
      }
    } catch (err: any) {
      console.error('Unexpected error fetching verification request:', err);
      setError('Unexpected error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Check if it's an image file
      if (!file.type.startsWith('image/')) {
        setError('Please upload an image file (e.g., PNG, JPEG, WebP).');
        return;
      }

      // Check if it's a processable image type
      if (!isProcessableImage(file)) {
        setError(`Invalid file type. Please upload: ${ACCEPTED_FILE_TYPES.join(', ')}`);
        return;
      }

      setError('');
      setUploading(true);

      try {
        let processedFile = file;
        const originalSizeKB = getFileSizeKB(file);

        // Auto-resize if the file exceeds 250KB
        if (originalSizeKB > MAX_FILE_SIZE_KB) {
          processedFile = await resizeImage(file, {
            maxSizeKB: MAX_FILE_SIZE_KB,
            maxWidth: 1200,
            maxHeight: 1200,
            quality: 0.8,
            outputFormat: 'jpeg'
          });

          const newSizeKB = getFileSizeKB(processedFile);
          setSuccess(`Image automatically resized from ${Math.round(originalSizeKB)}KB to ${Math.round(newSizeKB)}KB`);
        }

        setStudentCard(processedFile);
      } catch (error) {
        console.error('Error processing image:', error);
        setError('Failed to process image. Please try a different image or contact support.');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) {
      setError('User not authenticated. Please log in.');
      return;
    }
    if (!studentCard) {
      setError('Please upload your student card.');
      return;
    }
    if (!isValidRegistrationNumber(registrationNumber)) {
      setError('Invalid registration number. Format: FA23-BSE-098');
      return;
    }
    if (!isValidPhoneNumber(phoneNumber)) {
      setError('Invalid phone number. Format: +1234567890');
      return;
    }
    
    // Validate file
    if (!isValidImageFile(studentCard)) {
      setError(`Invalid file type. Please upload: ${ACCEPTED_FILE_TYPES.join(', ')}`);
      return;
    }
    
    // Since we auto-resize images in handleFileChange, this should not trigger
    // but keeping as a safety check
    const fileSizeKB = getFileSizeKB(studentCard);
    if (fileSizeKB > MAX_FILE_SIZE_KB) {
      setError(`File size exceeds ${MAX_FILE_SIZE_KB}KB. Please try uploading again.`);
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const fileName = `${user.id}-${Date.now()}-${studentCard.name}`;
      const { error: uploadError } = await supabase.storage
        .from('student-cards')
        .upload(fileName, studentCard);

      if (uploadError) {
        // Log error for debugging in development only
        if (import.meta.env.DEV) {
          console.error('Upload error:', uploadError);
        }
        if (uploadError.message.includes('Bucket not found')) {
          setError('Storage bucket not found. Please contact support at salmanahmadyt@gmail.com.');
        } else if (uploadError.message.includes("The object exceeded the maximum allowed size")) {
          setError(`File size exceeds ${MAX_FILE_SIZE_KB}KB. Please try uploading the image again.`);
          return;
        } else {
          setError('Failed to upload student card: ' + uploadError.message);
        }
        return;
      }

      const { error: insertError } = await supabase
        .from('verifications')
        .upsert({
          user_id: user.id,
          student_card_path: fileName, // Store the file path
          registration_number: registrationNumber,
          phone_number: phoneNumber,
          status: 'pending',
        });

      if (insertError) {
        // Log error for debugging in development only
        if (import.meta.env.DEV) {
          console.error('Insert error:', insertError);
        }
        setError('Failed to submit verification request: ' + insertError.message);
        await supabase.storage.from('student-cards').remove([fileName]);
        return;
      }

      setSuccess('Verification request submitted successfully! Awaiting admin approval.');
      setStudentCard(null);
      setRegistrationNumber('');
      setPhoneNumber('');
      fetchVerificationRequest();
    } catch (err: any) {
      // Log error for debugging in development only
      if (import.meta.env.DEV) {
        console.error('Unexpected error submitting verification request:', err);
      }
      setError('Unexpected error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary px-4">
        <div className="text-center">
          <svg
            className="animate-spin h-12 w-12 text-accbg-accent mx-auto mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-text-secondary text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user?.id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-text-primary mb-4">Please Log In</h1>
          <p className="text-text-secondary mb-6">
            You must be logged in to submit a verification request. Please log in to continue.
          </p>
          <Link to="/login">
            <Button
              variant="primary"
              className="px-6 py-3 bg-accent text-text-tertiary hover:bg-accent-hover transition-colors"
            >
              Log In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-text-primary">Profile Verification</h1>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg">
            {success}
          </div>
        )}

        {isVerified ? (
          <div className="bg-bg-secondary rounded-2xl p-6 shadow-lg text-center">
            <FaCheckCircle className="text-green-500 text-4xl mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-text-primary">Profile Verified</h2>
            <p className="mt-2 text-text-secondary">
              Your profile has been verified! You can now submit faculty reviews.
            </p>
          </div>
        ) : verificationRequest ? (
          <div className="bg-bg-secondary rounded-2xl p-6 shadow-lg">
            <h2 className="text-2xl font-semibold text-text-primary mb-4">Verification Status</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-bg-tertiary rounded-lg">
                <div>
                  <p className="text-sm text-text-secondary">Status</p>
                  <p
                    className={`text-lg font-medium ${
                      verificationRequest.status === 'approved'
                        ? 'text-green-600'
                        : verificationRequest.status === 'rejected'
                        ? 'text-red-600'
                        : 'text-yellow-600'
                    }`}
                  >
                    {verificationRequest.status.charAt(0).toUpperCase() + verificationRequest.status.slice(1)}
                  </p>
                </div>
              </div>
              {verificationRequest.status === 'rejected' && (
                <div className="p-4 bg-bg-tertiary rounded-lg">
                  <p className="text-sm text-text-secondary mb-2">Rejection Reason</p>
                  <p className="text-text-primary">{verificationRequest.rejection_reason || 'No reason provided'}</p>
                </div>
              )}
              <div className="p-4 bg-bg-tertiary rounded-lg">
                <p className="text-sm text-text-secondary mb-2">Student Card</p>
                {verificationRequest.student_card_url ? (
                  <a
                    href={verificationRequest.student_card_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:text-accent-hover underline"
                  >
                    View Uploaded Card
                  </a>
                ) : (
                  <p className="text-red-500">Unable to load student card image.</p>
                )}
              </div>
              <div className="p-4 bg-bg-tertiary rounded-lg">
                <p className="text-sm text-text-secondary mb-2">Registration Number</p>
                <p className="text-text-primary">{verificationRequest.registration_number}</p>
              </div>
              <div className="p-4 bg-bg-tertiary rounded-lg">
                <p className="text-sm text-text-secondary mb-2">Phone Number</p>
                <p className="text-text-primary">{verificationRequest.phone_number}</p>
              </div>
            </div>
            {verificationRequest.status === 'rejected' && (
              <button
                onClick={() => setVerificationRequest(null)}
                className="mt-6 px-6 py-2 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover transition-colors"
              >
                Submit New Request
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-bg-secondary rounded-2xl p-6 shadow-lg space-y-6">
            <h2 className="text-2xl font-semibold text-text-primary mb-4">Submit Verification Request</h2>
            <div>
              <label htmlFor="student-card" className="block text-sm font-medium text-text-secondary mb-2">
                University Student Card
              </label>
              <div className="flex items-center justify-center w-full">
                <label
                  htmlFor="student-card"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-bg-quaternary rounded-lg cursor-pointer bg-bg-primary hover:bg-bg-tertiary transition-colors"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <FaUpload className="w-8 h-8 text-text-secondary mb-2" />
                    <p className="text-sm text-text-secondary">
                      {studentCard ? studentCard.name : 'Upload your student card'}
                    </p>
                    {/* {!studentCard && (
                      <p className="text-xs text-text-secondary mt-1">
                        Images will be automatically resized to 250KB or less
                      </p>
                    )} */}
                  </div>
                  <input
                    id="student-card"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>
              {uploading && (
                <p className="mt-2 text-sm text-yellow-600 animate-pulse">Uploading student card...</p>
              )}
            </div>
            <div>
              <label htmlFor="registration-number" className="block text-sm font-medium text-text-secondary mb-2">
                University Registration Number
              </label>
              <input
                type="text"
                id="registration-number"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-bg-quaternary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accbg-accent transition-colors"
                placeholder="e.g., FA21-BCS-000"
                disabled={uploading}
              />
            </div>
            <div>
              <label htmlFor="phone-number" className="block text-sm font-medium text-text-secondary mb-2">
                Phone Number
              </label>
              <input
                type="text"
                id="phone-number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-bg-quaternary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accbg-accent transition-colors"
                placeholder="e.g., +1234567890"
                disabled={uploading}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-6 py-2 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover transition-colors disabled:opacity-50"
                disabled={uploading}
              >
                Submit Request
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ProfileVerification;