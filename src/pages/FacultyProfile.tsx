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
  const [successMessage, setSuccessMessage] = useState<string>('');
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
      <div className="flex items-center justify-center min-h-screen bg-bg-primary">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-accent border-t-accent rounded-full"
          />
          <span className="text-text-loader animate-pulse">Loading faculty profile...</span>
        </div>
      </div>
    );
  }

  if (!faculty) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg-primary">
        <div className="text-center text-text-primary p-8 bg-bg-secondary rounded-xl shadow-sm max-w-md mx-4">
          <h2 className="text-2xl font-semibold mb-4">Faculty Not Found</h2>
          <p className="text-text-secondary mb-6">The faculty profile you're looking for doesn't exist or an error occurred.</p>
          <Link to="/" className="inline-block bg-accent hover:bg-accent-hover text-text-tertiary font-medium px-6 py-2 rounded-lg transition-colors">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-bg-primary"
    >
      {/* Profile Header */}
      <div className="py-8 bg-bg-secondary shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="bg-bg-primary p-4 sm:p-6 rounded-2xl shadow-md flex flex-col sm:flex-row items-center gap-4 sm:gap-6 border border-bg-tertiary"
          >
            <motion.div 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative flex-shrink-0"
            >
              <div className="relative">
                <img
                  src={faculty.image_url || '/default-avatar.png'}
                  alt={faculty.name}
                  className="w-20 h-20 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-accent shadow-sm"
                />
                <div className="absolute inset-0 rounded-full border-4 border-transparent hover:border-accent transition-all duration-300 pointer-events-none" />
              </div>
            </motion.div>
            <div className="text-center sm:text-left space-y-3 flex-1">
              <div className="flex flex-col items-center sm:flex-row gap-2">
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <h1 className="text-xl sm:text-3xl font-semibold text-text-primary">{faculty.name}</h1>
                  <span className="bg-accent/10 text-accent text-xs sm:text-sm font-medium px-3 py-1 rounded-full shadow-sm max-w-[150px] truncate">
                    {faculty.department}
                  </span>
                </div>
                {faculty.hecapproved && (
                  <span className="bg-status-success-bg text-status-success-text text-xs font-semibold px-2 py-1 rounded-full shadow-sm">
                    HEC Approved
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-text-secondary">{faculty.designation}</p>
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
                    return <FaRegStar key={i} className="text-base sm:text-lg text-text-midgray" />;
                  }
                })}
                <span className="text-base sm:text-lg font-semibold text-text-primary">
                  {faculty.faculty_ratings?.avg_rating?.toFixed(2) || '0.00'}
                </span>
                <span className="text-text-secondary text-xs sm:text-sm ml-2">
                  ({faculty.faculty_ratings?.review_count || 0} reviews)
                </span>
              </div>
              {faculty.profilelink && (
                <motion.a
                  href={faculty.profilelink}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-block bg-accent text-text-tertiary font-medium px-4 py-2 rounded-lg hover:bg-accent-hover transition-colors shadow-sm w-full sm:w-auto mt-2 sm:mt-0"
                >
                  View Profile
                </motion.a>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {hasError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-status-error-bg text-status-error-text p-4 rounded-lg shadow-sm border border-status-error-hover"
          >
            {successMessage || 'There are some issues with the page. Please try again later.'}
          </motion.div>
        )}
        {!hasError && successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-status-success-bg text-status-success-text p-4 rounded-lg shadow-sm border border-status-success-hover"
          >
            {successMessage}
          </motion.div>
        )}

        {/* Research Interests */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary"
        >
          <h2 className="text-2xl font-semibold text-text-primary mb-4 flex items-center gap-2">
            <FaFlask className="text-accent" />
            Research Interests
          </h2>
          <div className="flex flex-wrap gap-3">
            {faculty.research_interests
              ?.map(interest => interest.replace('Area of Interest:', '').replace('and', '').trim())
              .filter(interest => interest)
              .map((interest, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ scale: 1.05, backgroundColor: 'var(--accent-color-hover)' }}
                  className="px-3 py-1.5 bg-accent/10 text-accent rounded-full text-sm flex items-center gap-2 hover:text-text-tertiary transition-all cursor-default"
                >
                  <FaMicroscope className="text-xs" />
                  {interest}
                </motion.div>
              ))}
          </div>
        </motion.div>

        {/* Review Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary"
        >
          <h2 className="text-2xl font-semibold text-text-primary mb-6">
            Share Your Experience
          </h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-3">
                Rating
              </label>
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => {
                  const ratingValue = i + 1;
                  return (
                    <motion.button
                      key={i}
                      onClick={() => handleStarClick(ratingValue)}
                      onMouseEnter={() => setHoverRating(ratingValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                      className="text-2xl transition-all duration-150"
                    >
                      {ratingValue <= (hoverRating || newReview.rating) ? (
                        <FaStar className="text-yellow-400 drop-shadow-sm" />
                      ) : (
                        <FaRegStar className="text-text-midgray hover:text-yellow-400/80" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-3">
                Review
              </label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full p-3 border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent/50 focus:border-accent/50 bg-bg-primary transition-all text-text-primary placeholder:text-text-secondary shadow-inner"
                rows={4}
                placeholder="Share your detailed experience with this faculty..."
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleReviewSubmission}
                variant="primary"
                className="gap-2 shadow-md hover:shadow-accent-lg"
              >
                {userReview ? 'Update Review' : 'Submit Review'}
              </Button>
              {userReview && (
                <Button
                  variant="danger"
                  onClick={handleDeleteReview}
                  className="gap-2 shadow-md"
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
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-bg-secondary p-6 rounded-2xl shadow-lg max-w-md w-full mx-4 border border-bg-tertiary"
              >
                <h2 className="text-2xl font-semibold text-text-primary mb-4">
                  Profile Verification Required
                </h2>
                <p className="text-text-secondary mb-6">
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
                      className="shadow-md hover:shadow-accent-lg"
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
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary"
        >
          <h2 className="text-2xl font-semibold text-text-primary mb-6">
            Student Experiences
          </h2>
          <AnimatePresence>
            {reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    whileHover={{ 
                      translateY: -2,
                      boxShadow: '0 4px 14px 0 rgba(0, 0, 0, 0.1)'
                    }}
                    className="p-4 bg-bg-primary rounded-lg transition-all border border-bg-tertiary"
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative shrink-0">
                        {review.profiles?.avatar_url ? (
                          <img
                            src={review.profiles.avatar_url}
                            alt={review.profiles?.full_name || 'Anonymous'}
                            className="w-10 h-10 rounded-full object-cover border border-bg-tertiary shadow-sm"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center border border-bg-tertiary">
                            <FaUser className="text-accent" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-baseline justify-between gap-2 mb-2">
                          <h3 className="font-medium text-text-primary">
                            {review.profiles?.full_name || 'Anonymous'}
                          </h3>
                          <div className="flex items-center gap-1 text-sm text-text-secondary">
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
                                className={`text-sm ${i < review.rating ? 'text-yellow-400' : 'text-text-midgray'}`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-text-primary leading-relaxed">
                          {review.comment}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-text-secondary p-8 bg-bg-primary rounded-lg border border-dashed border-bg-tertiary"
              >
                No reviews available for this faculty yet. Be the first to share your experience!
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default FacultyProfile;