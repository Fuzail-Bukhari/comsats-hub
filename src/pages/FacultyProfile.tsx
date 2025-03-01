import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/ui/button';
import { FaStar, FaStarHalf, FaRegStar, FaUser, FaFlask, FaMicroscope } from 'react-icons/fa';
import { Faculty, Review } from '../interface/types';
import { fetchFaculty, fetchReviews, fetchUserId, handleReviewSubmit, handleReviewDelete } from '../components/services/faculty';
import { useAuthStore } from '../stores/authStore';

const FacultyProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [newReview, setNewReview] = useState({ rating: 0, comment: '' });
  const [userId, setUserId] = useState<string | null>(null);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [hoverRating, setHoverRating] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [showVerificationPrompt, setShowVerificationPrompt] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>(''); // New state for success message
  const { user, profile } = useAuthStore();

  useEffect(() => {
    if (id) {
      fetchFaculty(id, setFaculty, setLoading).catch((err) => {
        console.error('Error fetching faculty:', err);
        setHasError(true);
      });
      fetchUserId(setUserId).catch((err) => {
        console.error('Error fetching user ID:', err);
        setHasError(true);
      });
    }
  }, [id]);

  useEffect(() => {
    if (id && userId) {
      fetchReviews(id, userId, setReviews, setUserReview).catch((err) => {
        console.error('Error fetching reviews:', err);
        setHasError(true);
      });
    }
  }, [id, userId]);

  const handleStarClick = (rating: number) => {
    setNewReview({ ...newReview, rating });
  };

  const handleDeleteReview = async () => {
    try {
      await handleReviewDelete(
        id!,
        userReview!,
        setUserReview,
        () => fetchFaculty(id!, setFaculty, setLoading),
        () => fetchReviews(id!, userId, setReviews, setUserReview)
      );
      setSuccessMessage('Review deleted successfully!');
    } catch (err) {
      console.error('Error deleting review:', err);
      setHasError(true);
    }
  };

  const handleReviewSubmission = async () => {
    if (!profile?.is_verified) {
      setShowVerificationPrompt(true);
      return;
    }

    if (newReview.rating < 1 || newReview.rating > 5) {
      setHasError(true);
      setSuccessMessage('Please select a rating between 1 and 5.');
      return;
    }

    if (!newReview.comment.trim()) {
      setHasError(true);
      setSuccessMessage('Please enter a comment for your review.');
      return;
    }

    try {
      await handleReviewSubmit(
        id!,
        userId,
        newReview,
        userReview,
        setNewReview,
        () => fetchFaculty(id!, setFaculty, setLoading),
        () => fetchReviews(id!, userId, setReviews, setUserReview)
      );
      setSuccessMessage('Review submitted successfully! It will be visible after admin approval.');
    } catch (err: any) {
      console.error('Error submitting review:', err);
      setHasError(true);
      setSuccessMessage('Error submitting review: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-primaryBg">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-accentColor/30 border-t-accentColor rounded-full animate-spin" />
          <span className="text-textLoader">Loading faculty profile...</span>
        </div>
      </div>
    );
  }

  if (!faculty) {
    return (
      <div className="text-center text-textPrimary pt-20">
        Faculty not found or an error occurred.
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-primaryBg"
    >
      {/* Profile Header */}
      <div className="py-8 bg-secondaryBg shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-primaryBg p-4 sm:p-6 rounded-2xl shadow-md flex flex-col sm:flex-row items-center gap-4 sm:gap-6"
          >
            <motion.div whileHover={{ scale: 1.05 }} className="relative flex-shrink-0">
              <img
                src={faculty.image_url || '/default-avatar.png'}
                alt={faculty.name}
                className="w-20 h-20 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-accentColor shadow-sm"
              />
            </motion.div>
            <div className="text-center sm:text-left space-y-3">
              <div className="flex flex-col items-center sm:flex-row gap-2">
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <h1 className="text-xl sm:text-3xl font-semibold text-textPrimary">{faculty.name}</h1>
                  <span className="bg-blue-100 text-accentColor text-xs sm:text-sm font-medium px-2 py-1 rounded-full shadow-sm max-w-[150px] truncate">
                    {faculty.department}
                  </span>
                </div>
                {faculty.hecapproved && (
                  <span className="bg-successBg text-successText text-xs font-semibold px-2 py-1 rounded-full shadow-sm">
                    HEC Approved
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-textSecondary">{faculty.designation}</p>
              <div className="flex items-center gap-1 sm:gap-2">
                {[...Array(5)].map((_, i) => {
                  const position = i + 1;
                  const rating = faculty.faculty_ratings?.avg_rating || 0;
                  const roundedRating = Math.round(rating * 2) / 2;
                  if (position <= Math.floor(roundedRating)) {
                    return <FaStar key={i} className="text-base sm:text-lg text-yellow-400" />;
                  } else if (position === Math.ceil(roundedRating) && roundedRating % 1 !== 0) {
                    return <FaStarHalf key={i} className="text-base sm:text-lg text-yellow-400" />;
                  } else {
                    return <FaRegStar key={i} className="text-base sm:text-lg text-textSecondary" />;
                  }
                })}
                <span className="text-base sm:text-lg font-semibold text-textPrimary">
                  {faculty.faculty_ratings?.avg_rating?.toFixed(2) || '0.00'}
                </span>
                <span className="text-textSecondary text-xs sm:text-sm ml-2">
                  ({faculty.faculty_ratings?.review_count || 0} reviews)
                </span>
              </div>
              {faculty.profilelink && (
                <a
                  href={faculty.profilelink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-accentColor text-white font-medium px-4 py-2 rounded-lg hover:bg-accentColorHover transition-colors w-full sm:w-auto mt-2 sm:mt-0"
                >
                  View Profile
                </a>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {hasError && (
          <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-8">
            {successMessage || 'There are some issues with the page. Please try again later.'}
          </div>
        )}
        {!hasError && successMessage && (
          <div className="bg-green-100 text-green-700 p-4 rounded-lg mb-8">
            {successMessage}
          </div>
        )}

        {/* Research Interests */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-2xl p-6 mb-8 shadow-sm"
        >
          <h2 className="text-2xl font-semibold text-textPrimary mb-4 flex items-center gap-2">
            <FaFlask className="text-accentColor" />
            Research Interests
          </h2>
          <div className="flex flex-wrap gap-3">
            {faculty.research_interests
              ?.map(interest => interest.replace('Area of Interest:', '').replace('and', '').trim())
              .filter(interest => interest)
              .map((interest, index) => (
                <motion.div
                  key={index}
                  whileHover={{ scale: 1.05 }}
                  className="px-3 py-1.5 bg-accentColor/10 text-accentColor rounded-full text-sm flex items-center gap-2"
                >
                  <FaMicroscope className="text-xs" />
                  {interest}
                </motion.div>
              ))}
          </div>
        </motion.div>

        {/* Review Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-2xl p-6 mb-8 shadow-sm"
        >
          <h2 className="text-2xl font-semibold text-textPrimary mb-6">
            Share Your Experience
          </h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-textSecondary mb-3">
                Rating
              </label>
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => {
                  const ratingValue = i + 1;
                  return (
                    <button
                      key={i}
                      onClick={() => handleStarClick(ratingValue)}
                      onMouseEnter={() => setHoverRating(ratingValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="text-2xl transition-transform duration-150 hover:scale-110"
                    >
                      {ratingValue <= (hoverRating || newReview.rating) ? (
                        <FaStar className="text-yellow-400" />
                      ) : (
                        <FaRegStar className="text-textTertiary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-textSecondary mb-3">
                Review
              </label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full p-3 border border-quaternaryBg rounded-lg focus:ring-2 focus:ring-accentColor/50 focus:border-accentColor/50 bg-secondaryBg transition-all text-textPrimary placeholder:text-textSecondary"
                rows={4}
                placeholder="Share your detailed experience with this faculty..."
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleReviewSubmission}
                variant="primary"
                className="gap-2"
              >
                {userReview ? 'Update Review' : 'Submit Review'}
              </Button>
              {userReview && (
                <Button
                  variant="danger"
                  onClick={handleDeleteReview}
                  className="gap-2"
                >
                  Delete Review
                </Button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Verification Prompt */}
        <AnimatePresence>
          {showVerificationPrompt && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="bg-secondaryBg p-6 rounded-2xl shadow-lg max-w-md w-full mx-4"
              >
                <h2 className="text-2xl font-semibold text-textPrimary mb-4">
                  Profile Verification Required
                </h2>
                <p className="text-textSecondary mb-6">
                  Your profile must be verified to submit faculty reviews. Please complete the verification process.
                </p>
                <div className="flex justify-end gap-3">
                  <Button
                    onClick={() => setShowVerificationPrompt(false)}
                    variant="secondary"
                  >
                    Cancel
                  </Button>
                  <Link to={`/profile/verification`}>
                    <Button
                      variant="primary"
                      className="bg-accentColor text-textTertiary hover:bg-accentColorHover"
                    >
                      Verify Profile
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reviews Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-2xl p-6 shadow-sm"
        >
          <h2 className="text-2xl font-semibold text-textPrimary mb-6">
            Student Experiences
          </h2>
          <AnimatePresence>
            {reviews.length > 0 ? (
              reviews.map((review) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-4 mb-4 bg-secondaryBg rounded-lg transition-all hover:shadow-xs"
                >
                  <div className="flex items-start gap-4">
                    <div className="relative shrink-0">
                      {review.profiles?.avatar_url ? (
                        <img
                          src={review.profiles.avatar_url}
                          alt={review.profiles?.full_name || 'Anonymous'}
                          className="w-10 h-10 rounded-full object-cover border border-quaternaryBg"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-accentColor/10 flex items-center justify-center border border-quaternaryBg">
                          <FaUser className="text-accentColor" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between gap-2 mb-2">
                        <h3 className="font-medium text-textPrimary">
                          {review.profiles?.full_name || 'Anonymous'}
                        </h3>
                        <div className="flex items-center gap-1 text-sm text-textSecondary">
                          <span>
                            {new Date(review.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <FaStar
                              key={i}
                              className={`text-sm ${i < review.rating ? 'text-yellow-400' : 'text-textTertiary'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-textPrimary leading-relaxed">
                        {review.comment}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="text-center text-textSecondary p-4">
                No reviews available for this faculty.
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default FacultyProfile;