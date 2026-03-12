import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import Button from '../../components/ui/button';
import { 
  FaStar, 
  FaRegStar, 
  FaUser, 
  FaFlask, 
  FaUserSecret, 
  FaTag, 
  FaCalendarAlt, 
  FaCheckCircle, 
  FaExternalLinkAlt, 
  FaPaperPlane, 
  FaTrash,
  FaChevronDown,
  FaChevronUp,
  FaSpinner,
  FaGraduationCap,
  FaMicroscope,
  FaQuoteRight
} from 'react-icons/fa';
import { Faculty, Review } from '../../interface/types';
import { fetchFaculty, fetchReviews, fetchUserId, handleReviewSubmit, handleReviewDelete } from '../../components/services/faculty';
import { useAuth } from '../../components/AuthContext';

const RATING_FACTORS = [
  {
    key: 'teaching_clarity',
    label: 'Teaching Clarity',
    description: 'How clearly concepts are explained'
  },
  {
    key: 'grading_fairness',
    label: 'Grading Fairness',
    description: 'Fairness in marking'
  },
  {
    key: 'course_engagement',
    label: 'Course Engagement',
    description: 'Lecture interactivity'
  },
  {
    key: 'availability_support',
    label: 'Availability',
    description: 'Accessibility outside class'
  },
  {
    key: 'punctuality',
    label: 'Punctuality',
    description: 'Timeliness of classes'
  },
  {
    key: 'assignment_load',
    label: 'Assignment Load',
    description: 'Workload manageability'
  },
  {
    key: 'exam_relevance',
    label: 'Exam Relevance',
    description: 'Exams reflect teaching'
  }
] as const;

const PRESET_TAGS = [
  'Strict', 'Lenient', 'Friendly', 'Professional', 'Helpful',
  'Responsive', 'Clear Explanations', 'Tough Grader', 'Fair Grader',
  'Interactive', 'Engaging', 'Organized', 'Punctual',
  'Easy Exams', 'Hard Exams', 'Relevant Content', 'Approachable',
  'Supportive', 'Demanding'
];

interface DetailedReview {
  teaching_clarity: number;
  grading_fairness: number;
  course_engagement: number;
  availability_support: number;
  punctuality: number;
  assignment_load: number;
  exam_relevance: number;
  tags: string[];
  is_anonymous: boolean;
}

const FacultyProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [newReview, setNewReview] = useState<DetailedReview>({
    teaching_clarity: 0,
    grading_fairness: 0,
    course_engagement: 0,
    availability_support: 0,
    punctuality: 0,
    assignment_load: 0,
    exam_relevance: 0,
    tags: [],
    is_anonymous: false
  });

  useEffect(() => {
    if (id) {
      const loadData = async () => {
        try {
          await fetchFaculty(id, setFaculty, setLoading);
          await fetchUserId(setUserId);
        } catch (err) {
          console.error('Error loading data:', err);
          toast.error('Failed to load data');
        }
      };
      loadData();
    }
  }, [id, user?.id]);

  useEffect(() => {
    if (id && userId) {
      fetchReviews(id, userId, setReviews, setUserReview);
    }
  }, [id, userId]);

  useEffect(() => {
    if (userReview) {
      setNewReview({
        teaching_clarity: userReview.teaching_clarity || 0,
        grading_fairness: userReview.grading_fairness || 0,
        course_engagement: userReview.course_engagement || 0,
        availability_support: userReview.availability_support || 0,
        punctuality: userReview.punctuality || 0,
        assignment_load: userReview.assignment_load || 0,
        exam_relevance: userReview.exam_relevance || 0,
        tags: userReview.tags || [],
        is_anonymous: userReview.is_anonymous || false
      });
      setShowReviewForm(true);
    }
  }, [userReview]);

  const handleRatingChange = (factor: keyof DetailedReview, rating: number) => {
    setNewReview(prev => ({
      ...prev,
      [factor]: rating
    }));
  };

  const handleTagToggle = (tag: string) => {
    setNewReview(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const calculateOverallRating = () => {
    const ratings = [
      newReview.teaching_clarity,
      newReview.grading_fairness,
      newReview.course_engagement,
      newReview.availability_support,
      newReview.punctuality,
      newReview.assignment_load,
      newReview.exam_relevance
    ].filter(r => r > 0);

    return ratings.length > 0 
      ? Math.round(ratings.reduce((sum, r) => sum + r, 0) / ratings.length)
      : 0;
  };

  const toggleReviewForm = () => {
    if (!user) {
      toast.error('Please sign in to submit a review');
      return;
    }
    setShowReviewForm(!showReviewForm);
  };

  const handleDeleteReview = async () => {
    if (!id || !userReview) return;
    
    try {
      setIsSubmitting(true);
      await handleReviewDelete(
        id,
        userReview,
        setUserReview,
        () => fetchFaculty(id, setFaculty, setLoading),
        () => fetchReviews(id, userId, setReviews, setUserReview)
      );
      toast.success('Review deleted');
    } catch (err) {
      console.error('Error deleting review:', err);
      toast.error('Failed to delete review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewSubmission = async () => {
    const overallRating = calculateOverallRating();
    if (overallRating === 0) {
      toast.error('Please provide at least one rating');
      return;
    }

    try {
      setIsSubmitting(true);
      const reviewData = {
        rating: overallRating,
        ...newReview,
        comment: null
      };

      await handleReviewSubmit(
        id!,
        userId!,
        reviewData,
        userReview,
        () => {
          setNewReview({
            teaching_clarity: 0,
            grading_fairness: 0,
            course_engagement: 0,
            availability_support: 0,
            punctuality: 0,
            assignment_load: 0,
            exam_relevance: 0,
            tags: [],
            is_anonymous: false
          });
        },
        () => fetchFaculty(id!, setFaculty, setLoading),
        () => fetchReviews(id!, userId, setReviews, setUserReview)
      );

      toast.success(userReview ? 'Review updated!' : 'Review submitted!');
      setShowReviewForm(false);
    } catch (err) {
      console.error('Error submitting review:', err);
      toast.error(`Failed to ${userReview ? 'update' : 'submit'} review`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-text-secondary">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!faculty) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <h2 className="text-xl font-semibold text-text-primary mb-2">Faculty Not Found</h2>
          <p className="text-sm text-text-secondary mb-4">The profile you're looking for doesn't exist.</p>
          <Link to="/" className="text-accent hover:text-accent-hover text-sm transition-colors">
            Return Home →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-bg-primary"
    >
      <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        {/* Profile Header */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-bg-secondary rounded-xl border border-bg-tertiary overflow-hidden mb-6"
        >
          <div className="p-6 flex flex-col sm:flex-row gap-6">
            <div className="flex-shrink-0">
              <div className="relative">
                <img
                  src={faculty.image_url || '/default-avatar.png'}
                  alt={faculty.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-bg-tertiary"
                  onError={(e) => (e.target as HTMLImageElement).src = '/default-avatar.png'}
                />
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-semibold text-text-primary">
                      {faculty.name}
                    </h1>
                    <p className="text-sm text-text-secondary mt-0.5">
                      {faculty.designation} • {faculty.department}
                    </p>
                  </div>
                  
                  {faculty.hecapproved && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-status-success-bg text-status-success-text text-xs rounded">
                      <FaCheckCircle className="text-xs" />
                      HEC Approved
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 mt-3">
                  <div className="flex items-center gap-1.5">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((i) => {
                        const rating = faculty.faculty_ratings?.avg_rating || 0;
                        return (
                          <FaStar
                            key={i}
                            className={`text-sm ${
                              i <= rating ? 'text-yellow-400' : 'text-text-secondary'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-sm font-medium text-text-primary">
                      {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}
                    </span>
                    <span className="text-xs text-text-secondary">
                      ({faculty.faculty_ratings?.review_count || 0} reviews)
                    </span>
                  </div>

                  {faculty.profilelink && (
                    <a
                      href={faculty.profilelink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-accent hover:text-accent-hover transition-colors"
                    >
                      <FaExternalLinkAlt className="text-xs" />
                      View Profile
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Research Interests */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-bg-secondary rounded-xl border border-bg-tertiary p-6 mb-6"
        >
          <h2 className="text-sm font-medium text-text-secondary mb-3 flex items-center gap-2">
            <FaFlask className="text-accent" />
            Research Interests
          </h2>
          
          {(() => {
            let interests: string[] = [];
            const researchInterests = faculty.research_interests as any;
            
            if (Array.isArray(researchInterests)) {
              interests = researchInterests.map((item: any) => String(item));
            } else if (researchInterests && typeof researchInterests === 'string') {
              interests = researchInterests.split(',').map(s => s.trim()).filter(s => s);
            }

            const cleanedInterests = interests
              .map(interest => {
                if (typeof interest === 'string') {
                  return interest
                    .replace(/Area of Interest:/gi, '')
                    .replace(/\band\b/gi, ',')
                    .split(',')
                    .map(s => s.trim())
                    .filter(s => s);
                }
                return String(interest).trim();
              })
              .flat()
              .filter(interest => interest && interest.length > 0);

            return cleanedInterests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {cleanedInterests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-bg-primary text-text-secondary text-xs rounded border border-bg-tertiary"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-secondary italic">No research interests specified</p>
            );
          })()}
        </motion.div>

        {/* Review Section */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-bg-secondary rounded-xl border border-bg-tertiary overflow-hidden"
        >
          {/* Review Toggle */}
          <button
            onClick={toggleReviewForm}
            className="w-full p-5 flex items-center justify-between gap-3 hover:bg-bg-tertiary transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent-transparent-transparent flex items-center justify-center">
                <FaQuoteRight className="text-accent text-sm" />
              </div>
              <div className="text-left">
                <h3 className="text-sm font-medium text-text-primary">
                  {userReview ? 'Edit Your Review' : 'Write a Review'}
                </h3>
                <p className="text-xs text-text-secondary">
                  Share your experience with this professor
                </p>
              </div>
            </div>
            <div className="text-text-secondary">
              {showReviewForm ? <FaChevronUp className="text-sm" /> : <FaChevronDown className="text-sm" />}
            </div>
          </button>

          {/* Review Form */}
          <AnimatePresence>
            {showReviewForm && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: 'auto' }}
                exit={{ height: 0 }}
                transition={{ duration: 0.2 }}
                className="border-t border-bg-tertiary"
              >
                <div className="p-5 space-y-5">
                  {/* Anonymous Toggle */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="anonymous"
                      checked={newReview.is_anonymous}
                      onChange={(e) => setNewReview(prev => ({ ...prev, is_anonymous: e.target.checked }))}
                      className="w-4 h-4 rounded border-bg-tertiary text-accent focus:ring-accent"
                    />
                    <label htmlFor="anonymous" className="flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer">
                      <FaUserSecret className="text-text-secondary" />
                      Submit anonymously
                    </label>
                  </div>

                  {/* Rating Factors */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-text-primary">Rate Teaching Factors</h4>
                      <p className="text-xs text-text-secondary">1 = Poor, 5 = Excellent</p>
                    </div>

                    <div className="grid gap-4">
                      {RATING_FACTORS.map((factor) => (
                        <div key={factor.key} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <label className="text-sm font-medium text-text-primary">
                                {factor.label}
                              </label>
                              <p className="text-xs text-text-secondary">
                                {factor.description}
                              </p>
                            </div>
                            <span className="text-sm font-medium text-text-secondary">
                              {newReview[factor.key as keyof DetailedReview]}/5
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((rating) => (
                              <button
                                key={rating}
                                onClick={() => handleRatingChange(factor.key as keyof DetailedReview, rating)}
                                className="flex-1 h-8 rounded border border-bg-tertiary hover:border-accent transition-colors group"
                              >
                                <FaStar
                                  className={`mx-auto text-sm ${
                                    rating <= (newReview[factor.key as keyof DetailedReview] as number || 0)
                                      ? 'text-yellow-400'
                                      : 'text-text-secondary group-hover:text-yellow-400/50'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Overall Rating */}
                  <div className="flex items-center justify-between p-3 bg-bg-primary rounded-lg border border-bg-tertiary">
                    <span className="text-xs font-medium text-text-secondary">Overall Rating</span>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <FaStar
                            key={star}
                            className={`text-sm ${
                              star <= calculateOverallRating() ? 'text-yellow-400' : 'text-text-secondary'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-medium text-text-primary">
                        {calculateOverallRating()}.0/5
                      </span>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-medium text-text-primary">Add Tags</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_TAGS.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => handleTagToggle(tag)}
                          className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                            newReview.tags.includes(tag)
                              ? 'bg-accent-transparent text-white border-accent-active'
                              : 'bg-bg-primary text-text-secondary border-bg-tertiary hover:border-accent-hover'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    {newReview.tags.length > 0 && (
                      <p className="text-xs text-text-secondary">
                        Selected: {newReview.tags.join(', ')}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      onClick={handleReviewSubmission}
                      disabled={isSubmitting}
                      size="sm"
                      className="gap-1.5"
                    >
                      {isSubmitting ? (
                        <>
                          <FaSpinner className="animate-spin text-xs" />
                          Processing
                        </>
                      ) : userReview ? (
                        <>
                          Update Review
                        </>
                      ) : (
                        <>
                          <FaPaperPlane className="text-xs" />
                          Submit Review
                        </>
                      )}
                    </Button>
                    
                    {userReview && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={handleDeleteReview}
                        disabled={isSubmitting}
                        className="gap-1.5"
                      >
                        <FaTrash className="text-xs" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Reviews List */}
          <div className="border-t border-bg-tertiary">
            <div className="p-5">
              <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center gap-2">
                <FaGraduationCap className="text-accent text-xs" />
                Student Experiences ({reviews.length})
              </h3>

              <AnimatePresence mode="wait">
                {reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <motion.div
                        key={review.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="p-4 bg-bg-primary rounded-lg border border-bg-tertiary"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0">
                            {!review.is_anonymous && review.profiles?.avatar_url ? (
                              <img
                                src={review.profiles.avatar_url}
                                alt=""
                                className="w-8 h-8 rounded-full object-cover border border-bg-tertiary"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-accent-transparent flex items-center justify-center">
                                {review.is_anonymous ? (
                                  <FaUserSecret className="text-accent text-xs" />
                                ) : (
                                  <FaUser className="text-accent text-xs" />
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <span className="text-sm font-medium text-text-primary">
                                {review.is_anonymous ? 'Anonymous' : (review.profiles?.full_name || 'Student')}
                              </span>
                              <div className="flex items-center gap-2">
                                <div className="flex gap-0.5">
                                  {[1, 2, 3, 4, 5].map((i) => (
                                    <FaStar
                                      key={i}
                                      className={`text-xs ${
                                        i <= review.rating ? 'text-yellow-400' : 'text-text-secondary'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs text-text-secondary">
                                  {new Date(review.created_at).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </span>
                              </div>
                            </div>

                            {/* Detailed Ratings */}
                            <div className="grid grid-cols-2 gap-2 mb-3">
                              {RATING_FACTORS.map((factor) => {
                                const rating = review[factor.key as keyof Review] as number;
                                if (!rating || rating === 0) return null;
                                
                                return (
                                  <div key={factor.key} className="flex items-center justify-between">
                                    <span className="text-xs text-text-secondary">{factor.label}:</span>
                                    <div className="flex items-center gap-1">
                                      <div className="flex gap-0.5">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                          <FaStar
                                            key={i}
                                            className={`text-[6px] ${
                                              i <= rating ? 'text-yellow-400' : 'text-text-secondary'
                                            }`}
                                          />
                                        ))}
                                      </div>
                                      <span className="text-xs text-text-secondary">{rating}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Tags */}
                            {(review.tags ?? []).length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {(review.tags ?? []).map((tag, index) => (
                                  <span
                                    key={index}
                                    className="px-2 py-0.5 bg-accent-transparent text-accent text-xs rounded-full border border-accent-active"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 rounded-full bg-bg-tertiary flex items-center justify-center mx-auto mb-3">
                      <FaQuoteRight className="text-text-secondary text-lg" />
                    </div>
                    <p className="text-sm text-text-secondary">No reviews yet</p>
                    <p className="text-xs text-text-secondary mt-1">
                      Be the first to share your experience
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default FacultyProfile;