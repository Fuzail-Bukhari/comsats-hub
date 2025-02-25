import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/ui/button';
import { FaUser, FaStar, FaRegStar, FaFlask, FaMicroscope } from 'react-icons/fa';
import { Faculty, Review } from '../interface/types';
import { fetchFaculty, fetchReviews, fetchUserId, handleReviewSubmit, handleReviewDelete } from '../components/services/faculty';

const FacultyProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [newReview, setNewReview] = useState({ rating: 0, comment: '' });
  const [userId, setUserId] = useState<string | null>(null);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [hoverRating, setHoverRating] = useState(0);

  useEffect(() => {
    if (id) {
      fetchFaculty(id, setFaculty, setLoading);
      fetchUserId(setUserId);
    }
  }, [id]);

  useEffect(() => {
    if (id && userId) {
      fetchReviews(id, userId, setReviews, setUserReview);
    }
  }, [id, userId]);

  const handleStarClick = (rating: number) => {
    setNewReview({ ...newReview, rating });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-secondaryBg to-accentColor/10">
        <div className="animate-pulse text-2xl text-accentColor">Loading Faculty Profile...</div>
      </div>
    );
  }

  if (!faculty) {
    return <div className="text-center text-textPrimary pt-20">Faculty not found</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-gradient-to-br from-secondaryBg to-accentColor/10"
    >
      {/* Profile Header */}
      <div className="relative py-20 bg-gradient-to-r to-primaryBg shadow-xl">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="backdrop-blur-lg bg-white/10 p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center gap-8"
          >
            <motion.div whileHover={{ scale: 1.05 }} className="relative">
              <img
                src={faculty.image_url || '/default-avatar.png'}
                alt={faculty.name}
                className="w-48 h-48 rounded-full object-cover border-4 border-white shadow-xl"
              />
              <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 bg-white text-black text-center px-4 py-1 rounded-full text-sm font-medium shadow-md">
                {faculty.department}
              </div>
            </motion.div>
            
            <div className="text-center md:text-left space-y-4">
              <h1 className="text-5xl font-bold text-textPrimary">{faculty.name}</h1>
              <p className="text-2xl text-textSecondary">{faculty.designation}</p>
              <div className="flex items-center justify-center md:justify-start gap-2">
                {[...Array(5)].map((_, i) => (
                  <FaStar
                    key={i}
                    className={`text-2xl ${i < (faculty.faculty_ratings?.avg_rating || 0) ? 'text-yellow-400' : 'text-textSecondary'}`}
                  />
                ))}
                <span className="text-textSecondary text-lg ml-2">
                  ({faculty.faculty_ratings?.review_count || 0} reviews)
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-12 -mt-24">
        {/* Research Interests */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-3xl p-8 mb-8 shadow-xl"
        >
          <h2 className="text-3xl font-bold text-textPrimary mb-6 flex items-center gap-3">
            <FaFlask className="text-accentColor text-2xl" />
            Research Interests
          </h2>
          <div className="flex flex-wrap gap-4">
            {faculty.research_interests?.map((interest, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.05 }}
                className="px-4 py-2 bg-accentColor/10 text-accentColor rounded-full flex items-center gap-2"
              >
                <FaMicroscope className="text-sm" />
                <span className="font-medium">{interest}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Review Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-3xl p-8 mb-8 shadow-xl"
        >
          <h2 className="text-3xl font-bold text-textPrimary mb-6">Share Your Experience</h2>
          <div className="space-y-6">
            <div>
              <label className="block text-lg font-medium text-textSecondary mb-2">Your Rating</label>
              <div className="flex gap-2">
                {[...Array(5)].map((_, i) => {
                  const ratingValue = i + 1;
                  return (
                    <button
                      key={i}
                      onClick={() => handleStarClick(ratingValue)}
                      onMouseEnter={() => setHoverRating(ratingValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="text-3xl transition-transform hover:scale-125"
                    >
                      {ratingValue <= (hoverRating || newReview.rating) ? (
                        <FaStar className="text-yellow-400" />
                      ) : (
                        <FaRegStar className="text-textSecondary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div>
              <label className="block text-lg font-medium text-textSecondary mb-2">Your Review</label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full p-4 border border-tertiaryBg rounded-xl focus:ring-2 focus:ring-accentColor focus:border-transparent transition-all text-textPrimary bg-primaryBg"
                rows={4}
                placeholder="Share your experience with this faculty..."
              />
            </div>
            
            <div className="flex gap-4">
              <Button
                onClick={() =>
                  handleReviewSubmit(
                    id!,
                    userId,
                    newReview,
                    userReview,
                    setNewReview,
                    () => fetchFaculty(id!, setFaculty, setLoading),
                    () => fetchReviews(id!, userId, setReviews, setUserReview)
                  )
                }
                variant="primary"
                className="px-4 py-2 text-lg text-textPrimary rounded-xl hover:shadow-lg transition-all"
              >
                {userReview ? 'Update Review' : 'Submit Review'}
              </Button>
              {userReview && (
                <Button
                  variant="danger"
                  className="px-4 py-2 text-lg rounded-xl hover:shadow-lg transition-all"
                  onClick={() =>
                    handleReviewDelete(
                      id!,
                      userReview,
                      setUserReview,
                      () => fetchFaculty(id!, setFaculty, setLoading),
                      () => fetchReviews(id!, userId, setReviews, setUserReview)
                    )
                  }
                >
                  Delete Review
                </Button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Reviews Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-tertiaryBg rounded-3xl p-8 shadow-xl"
        >
          <h2 className="text-3xl font-bold text-textPrimary mb-8">Student Experiences</h2>
          <AnimatePresence>
            {reviews.map((review) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-6 mb-6 bg-secondaryBg rounded-xl transition-all hover:shadow-md"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative">
                    {review.profiles.avatar_url ? (
                      <img
                        src={review.profiles.avatar_url}
                        alt={review.profiles.full_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-accentColor/10 flex items-center justify-center">
                        <FaUser className="text-accentColor text-xl" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-textPrimary">{review.profiles.full_name}</h3>
                    <div className="flex items-center gap-2 text-sm text-textSecondary">
                      <span>{new Date(review.created_at).toLocaleDateString()}</span>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <FaStar
                            key={i}
                            className={`text-sm ${i < review.rating ? 'text-yellow-400' : 'text-textSecondary/30'}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-textPrimary leading-relaxed">{review.comment}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default FacultyProfile;