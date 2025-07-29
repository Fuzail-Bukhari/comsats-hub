import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import Button from '../../components/ui/button';
import { 
  FaStar, 
  FaStarHalfAlt, 
  FaRegStar, 
  FaUser, 
  FaFlask, 
  FaMicroscope, 
  FaUserSecret, 
  FaTag, 
  FaCalendarAlt, 
  FaCheckCircle, 
  FaCommentAlt, 
  FaCommentSlash, 
  FaExternalLinkAlt, 
  FaGraduationCap, 
  FaPaperPlane, 
  FaSave, 
  FaShieldAlt, 
  FaTags, 
  FaTrash, 
  FaUserCheck,
  FaChevronDown,
  FaChevronUp,
  FaSpinner
} from 'react-icons/fa';
import { Faculty, Review } from '../../interface/types';
import { fetchFaculty, fetchReviews, fetchUserId, handleReviewSubmit, handleReviewDelete } from '../../components/services/faculty';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';

const RATING_FACTORS = [
  {
    key: 'teaching_clarity',
    label: 'Teaching Clarity',
    description: 'How clearly does the teacher explain concepts?'
  },
  {
    key: 'grading_fairness',
    label: 'Grading Fairness',
    description: 'Are quizzes, assignments, and exams marked fairly?'
  },
  {
    key: 'course_engagement',
    label: 'Course Engagement',
    description: 'How interactive and engaging are the lectures?'
  },
  {
    key: 'availability_support',
    label: 'Availability/Support',
    description: 'Is the teacher available outside class (email, office hours, etc.)?'
  },
  {
    key: 'punctuality',
    label: 'Punctuality',
    description: 'Does the teacher start and end classes on time consistently?'
  },
  {
    key: 'assignment_load',
    label: 'Assignment Load',
    description: 'Is the workload manageable or too much?'
  },
  {
    key: 'exam_relevance',
    label: 'Exam Relevance',
    description: 'Do exams reflect what was actually taught?'
  }
] as const;

const PRESET_TAGS = [
  'Strict', 'Lenient', 'Friendly', 'Professional', 'Helpful',
  'Responsive', 'Clear Explanations', 'Tough Grader', 'Fair Grader',
  'Interactive', 'Boring Lectures', 'Engaging', 'Organized',
  'Disorganized', 'Punctual', 'Often Late', 'Easy Exams',
  'Hard Exams', 'Relevant Content', 'Outdated Material',
  'Approachable', 'Intimidating', 'Supportive', 'Demanding'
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
  const [isVerified, setIsVerified] = useState(false);
  const [showVerificationPrompt, setShowVerificationPrompt] = useState(false);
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

  // Fetch verification status
  const fetchUserVerificationStatus = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('is_verified')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        setIsVerified(data.is_verified);
      }
    } catch (err) {
      console.error('Error fetching verification status:', err);
    }
  };

  // Fetch initial data
  useEffect(() => {
    if (id) {
      const loadData = async () => {
        try {
          await fetchFaculty(id, setFaculty, setLoading);
          await fetchUserId(setUserId);
          if (user?.id) await fetchUserVerificationStatus();
        } catch (err) {
          console.error('Error loading data:', err);
          toast.error('Failed to load data. Please refresh the page.');
        }
      };
      loadData();
    }
  }, [id, user?.id]);

  // Fetch reviews when userId is available
  useEffect(() => {
    if (id && userId) {
      fetchReviews(id, userId, setReviews, setUserReview);
    }
  }, [id, userId]);

  // Populate form if user has existing review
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
      ? Math.round(ratings.reduce((sum, r) => sum + r, 0) / ratings.length * 10) / 10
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
      toast.success('Review deleted successfully');
    } catch (err) {
      console.error('Error deleting review:', err);
      toast.error('Failed to delete review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviewSubmission = async () => {
    if (!isVerified) {
      setShowVerificationPrompt(true);
      return;
    }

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
          <p className="text-text-secondary mb-6">The faculty profile you're looking for doesn't exist.</p>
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
      className="min-h-screen bg-bg-primary transition-colors duration-300"
    >
      {/* Profile Header */}
      <div className="py-8 bg-bg-secondary shadow-sm transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="bg-bg-primary p-6 sm:p-8 rounded-2xl shadow-md flex flex-col sm:flex-row items-center gap-6 border border-bg-tertiary transition-all duration-300"
          >
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="relative flex-shrink-0"
            >
              <div className="relative group">
                <img
                  src={faculty.image_url || '/default-avatar.png'}
                  alt={faculty.name}
                  className="w-24 h-24 sm:w-36 sm:h-36 rounded-full object-cover border-[5px] border-accent shadow-lg transition-all duration-300 group-hover:border-accent-hover"
                  onError={(e) => (e.target as HTMLImageElement).src = '/default-avatar.png'}
                />
                <div className="absolute inset-0 rounded-full bg-accent-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
            </motion.div>

            <div className="text-center sm:text-left space-y-3 flex-1">
              <div className="flex flex-col items-center sm:items-start gap-3">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <h1 className="text-2xl sm:text-4xl font-bold text-text-primary tracking-tight">
                    {faculty.name}
                  </h1>
                  <div className="flex gap-2 flex-wrap justify-center">
                    <span className="bg-accent-transparent text-accent text-sm font-medium px-3 py-1.5 rounded-full shadow-sm hover:bg-acborder-accent-hover transition-colors">
                      {faculty.department}
                    </span>
                    {faculty.hecapproved && (
                      <span className="bg-status-success-bg text-status-success-text text-sm font-semibold px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 hover:bg-status-success-hover transition-colors">
                        <FaCheckCircle className="text-xs" />
                        HEC Approved
                      </span>
                    )}
                  </div>
                </div>
                
                <p className="text-sm sm:text-base text-text-secondary max-w-prose">
                  {faculty.designation}
                </p>
                
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => {
                      const position = i + 1;
                      const rating = faculty.faculty_ratings?.avg_rating || 0;
                      const roundedRating = Math.round(rating * 2) / 2;
                      
                      return (
                        <motion.div
                          key={i}
                          whileHover={{ scale: 1.2 }}
                          className="cursor-help"
                          title={`${rating.toFixed(2)} average rating`}
                        >
                          {position <= Math.floor(roundedRating) ? (
                            <FaStar className="text-lg sm:text-xl text-yellow-400" />
                          ) : position === Math.ceil(roundedRating) && roundedRating % 1 !== 0 ? (
                            <FaStarHalfAlt className="text-lg sm:text-xl text-yellow-400" />
                          ) : (
                            <FaRegStar className="text-lg sm:text-xl text-text-midgray" />
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg sm:text-xl font-bold text-text-primary">
                      {faculty.faculty_ratings?.avg_rating?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-sm text-text-secondary">
                      ({faculty.faculty_ratings?.review_count || 0} reviews)
                    </span>
                  </div>
                </div>
              </div>

              {faculty.profilelink && (
                <motion.a
                  href={faculty.profilelink}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 bg-accent text-text-tertiary font-medium px-5 py-2.5 rounded-lg hover:bg-accent-hover transition-all shadow-md hover:shadow-accent-lg mt-4"
                >
                  <FaExternalLinkAlt className="text-sm" />
                  View Full Profile
                </motion.a>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Research Interests */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary transition-colors duration-300"
        >
          <h2 className="text-2xl font-semibold text-text-primary mb-5 flex items-center gap-3">
            <FaFlask className="text-accent text-xl" />
            <span>Research Interests</span>
          </h2>
          
          {Array.isArray(faculty.research_interests) && faculty.research_interests.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {faculty.research_interests
                .map(interest => interest.replace('Area of Interest:', '').replace('and', '').trim())
                .filter(interest => interest)
                .map((interest, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 * index }}
                    whileHover={{
                      scale: 1.05,
                      backgroundColor: 'var(--accent-color-hover)',
                      color: 'var(--text-tertiary)'
                    }}
                    className="px-4 py-2 bg-accent-transparent text-accent rounded-full text-sm flex items-center gap-2 transition-all cursor-default hover:shadow-sm"
                  >
                    <FaMicroscope className="text-xs flex-shrink-0" />
                    <span className="truncate max-w-[200px]">{interest}</span>
                  </motion.div>
                ))}
            </div>
          ) : (
            <p className="text-text-secondary italic">No research interests specified</p>
          )}
        </motion.div>

        {/* Review Submission Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-bg-secondary rounded-2xl shadow-sm border border-bg-tertiary transition-colors duration-300 overflow-hidden"
        >
          <button
            onClick={toggleReviewForm}
            className="w-full p-6 flex items-center justify-between gap-4 text-left focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-bg-secondary rounded-t-2xl"
            aria-expanded={showReviewForm}
            aria-controls="review-form-section"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-accent-transparent text-accent">
                <FaCommentAlt className="text-xl" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-text-primary">
                  {userReview ? 'Edit Your Review' : 'Write a Review'}
                </h2>
                <p className="text-sm text-text-secondary mt-1">
                  {showReviewForm ? 'Click to hide review form' : 'Share your experience with this professor'}
                </p>
              </div>
            </div>
            <motion.div
              animate={{ rotate: showReviewForm ? 180 : 0 }}
              transition={{ duration: 0.3 }}
              className="text-text-secondary"
            >
              {showReviewForm ? <FaChevronUp /> : <FaChevronDown />}
            </motion.div>
          </button>

          <AnimatePresence>
            {showReviewForm && (
              <motion.div
                id="review-form-section"
                initial={{ height: 0, opacity: 0 }}
                animate={{ 
                  height: 'auto',
                  opacity: 1,
                  transition: {
                    height: { duration: 0.3, ease: 'easeOut' },
                    opacity: { duration: 0.2, delay: 0.1 }
                  }
                }}
                exit={{ 
                  height: 0,
                  opacity: 0,
                  transition: {
                    height: { duration: 0.2 },
                    opacity: { duration: 0.1 }
                  }
                }}
                className="px-6 pb-6"
              >
                <div className="pt-4 border-t border-bg-tertiary space-y-6">
                  {/* Anonymous Toggle */}
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="flex items-center gap-3 p-3 bg-bg-primary rounded-lg border border-bg-tertiary"
                  >
                    <input
                      type="checkbox"
                      id="anonymous"
                      checked={newReview.is_anonymous}
                      onChange={(e) => setNewReview(prev => ({ ...prev, is_anonymous: e.target.checked }))}
                      className="w-5 h-5 text-accent bg-bg-primary border-bg-tertiary rounded focus:ring-accent focus:ring-2 cursor-pointer"
                    />
                    <label htmlFor="anonymous" className="flex items-center gap-2 text-sm font-medium text-text-secondary cursor-pointer">
                      <FaUserSecret className="text-accent" />
                      Submit anonymously
                    </label>
                  </motion.div>

                  {/* Rating Factors */}
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-lg font-medium text-text-primary mb-1">Rate Teaching Factors</h3>
                      <p className="text-sm text-text-secondary">Rate each factor from 1 to 5 stars (1 = Poor, 5 = Excellent)</p>
                    </div>
                    
                    {RATING_FACTORS.map((factor) => (
                      <motion.div
                        key={factor.key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="space-y-2 p-3 bg-bg-primary rounded-lg border border-bg-tertiary"
                      >
                        <div className="mb-2">
                          <label className="block text-sm font-medium text-text-primary">
                            {factor.label}
                          </label>
                          <p className="text-xs text-text-secondary">{factor.description}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((rating) => (
                              <motion.button
                                key={rating}
                                onClick={() => handleRatingChange(factor.key as keyof DetailedReview, rating)}
                                whileHover={{ scale: 1.15 }}
                                whileTap={{ scale: 0.9 }}
                                className="text-xl transition-all duration-150"
                                aria-label={`Rate ${rating} stars for ${factor.label}`}
                              >
                                {rating <= (newReview[factor.key as keyof DetailedReview] as number || 0) ? (
                                  <FaStar className="text-yellow-400 drop-shadow-sm" />
                                ) : (
                                  <FaRegStar className="text-text-midgray hover:text-yellow-400/80" />
                                )}
                              </motion.button>
                            ))}
                          </div>
                          <span className="text-sm font-medium text-text-primary min-w-[40px]">
                            {newReview[factor.key as keyof DetailedReview] as number || 0}/5
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Overall Rating Display */}
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="bg-bg-primary rounded-lg p-4 border border-bg-tertiary flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <FaStar className="text-yellow-400 text-lg" />
                      <span className="text-sm font-medium text-text-secondary">Overall Rating:</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <FaStar
                            key={star}
                            className={`text-lg ${star <= calculateOverallRating()
                              ? 'text-yellow-400'
                              : 'text-text-midgray'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-lg font-bold text-text-primary">
                        {calculateOverallRating().toFixed(1)}/5
                      </span>
                    </div>
                  </motion.div>

                  {/* Tags Selection */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center gap-2 p-3 bg-bg-primary rounded-lg border border-bg-tertiary">
                      <FaTags className="text-accent" />
                      <label className="text-sm font-medium text-text-primary">
                        Add Tags (Select all that apply)
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_TAGS.map((tag) => (
                        <motion.button
                          key={tag}
                          onClick={() => handleTagToggle(tag)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className={`px-4 py-1.5 rounded-full text-sm border transition-all ${
                            newReview.tags.includes(tag)
                              ? 'bg-accent text-text-tertiary border-accent shadow-sm'
                              : 'bg-bg-primary text-text-secondary border-bg-tertiary hover:border-accent hover:text-accent'
                          }`}
                          aria-pressed={newReview.tags.includes(tag)}
                        >
                          {tag}
                        </motion.button>
                      ))}
                    </div>
                    {newReview.tags.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-text-secondary">
                        <FaCheckCircle className="text-status-success-text" />
                        <span>Selected: {newReview.tags.join(', ')}</span>
                      </div>
                    )}
                  </motion.div>

                  {/* Form Actions */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="flex flex-wrap gap-3 pt-2"
                  >
                    <Button
                      onClick={handleReviewSubmission}
                      variant="primary"
                      className="gap-2 shadow-md hover:shadow-accent-lg"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <FaSpinner className="animate-spin" />
                          Processing...
                        </>
                      ) : userReview ? (
                        <>
                          <FaSave /> Update Review
                        </>
                      ) : (
                        <>
                          <FaPaperPlane /> Submit Review
                        </>
                      )}
                    </Button>
                    {userReview && (
                      <Button
                        variant="danger"
                        onClick={handleDeleteReview}
                        className="gap-2 shadow-md"
                        disabled={isSubmitting}
                      >
                        <FaTrash /> Delete Review
                      </Button>
                    )}
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Reviews Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary transition-colors duration-300"
        >
          <h2 className="text-2xl font-semibold text-text-primary mb-6 flex items-center gap-3">
            <FaGraduationCap className="text-accent text-xl" />
            <span>Student Experiences</span>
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
                      translateY: -3,
                      boxShadow: '0 6px 16px 0 rgba(0, 0, 0, 0.1)'
                    }}
                    className="p-5 bg-bg-primary rounded-xl transition-all border border-bg-tertiary hover:border-accent/30"
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative shrink-0">
                        {!review.is_anonymous && review.profiles?.avatar_url ? (
                          <img
                            src={review.profiles.avatar_url}
                            alt={review.profiles?.full_name || 'User'}
                            className="w-12 h-12 rounded-full object-cover border-2 border-bg-tertiary shadow-sm"
                            onError={(e) => (e.target as HTMLImageElement).src = '/default-avatar.png'}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-accent-transparent flex items-center justify-center border-2 border-bg-tertiary">
                            {review.is_anonymous ? (
                              <FaUserSecret className="text-accent text-lg" />
                            ) : (
                              <FaUser className="text-accent text-lg" />
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-3">
                          <h3 className="font-semibold text-text-primary truncate">
                            {review.is_anonymous ? 'Anonymous Student' : (review.profiles?.full_name || 'Student')}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-text-secondary">
                            <FaCalendarAlt className="text-xs opacity-70" />
                            <span>
                              {new Date(review.created_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3 mb-4">
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <FaStar
                                key={i}
                                className={`text-base ${i < review.rating ? 'text-yellow-400' : 'text-text-midgray'}`}
                              />
                            ))}
                          </div>
                          <span className="text-base font-semibold text-text-primary">
                            {review.rating}/5 Overall
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                          {RATING_FACTORS.map((factor) => {
                            const rating = review[factor.key as keyof Review] as number;
                            if (!rating || rating === 0) return null;
                            
                            return (
                              <div key={factor.key} className="flex items-center justify-between text-sm">
                                <span className="text-text-secondary">{factor.label}:</span>
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <FaStar
                                      key={i}
                                      className={`text-xs ${i < rating ? 'text-yellow-400' : 'text-text-midgray'}`}
                                    />
                                  ))}
                                  <span className="text-text-primary ml-1">{rating}/5</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {(review.tags ?? []).length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {(review.tags ?? []).map((tag, index) => (
                              <motion.span
                                key={index}
                                whileHover={{ scale: 1.05 }}
                                className="px-3 py-1 text-xs bg-accent-transparent text-accent rounded-full border border-accent-hover flex items-center gap-1"
                              >
                                <FaTag className="text-xs opacity-70" />
                                {tag}
                              </motion.span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center p-8 bg-bg-primary rounded-lg border-2 border-dashed border-bg-tertiary"
              >
                <FaCommentSlash className="mx-auto text-3xl text-text-secondary mb-3" />
                <h3 className="text-lg font-medium text-text-primary mb-2">
                  No Reviews Yet
                </h3>
                <p className="text-text-secondary max-w-md mx-auto">
                  Be the first to share your experience with {faculty.name.split(' ')[0]}!
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Verification Modal */}
        <AnimatePresence>
          {showVerificationPrompt && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-bg-secondary p-6 rounded-2xl shadow-lg max-w-md w-full mx-4 border border-bg-tertiary"
              >
                <div className="flex items-center gap-3 mb-4">
                  <FaShieldAlt className="text-accent text-2xl" />
                  <h2 className="text-2xl font-semibold text-text-primary">
                    Verification Required
                  </h2>
                </div>
                <p className="text-text-secondary mb-6">
                  To ensure authentic reviews, please verify your student profile before submitting.
                </p>
                <div className="flex flex-col sm:flex-row justify-end gap-3">
                  <Button
                    onClick={() => setShowVerificationPrompt(false)}
                    variant="secondary"
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Link to="/profile/verification" className="w-full sm:w-auto">
                    <Button
                      variant="primary"
                      className="w-full shadow-md hover:shadow-accent-lg gap-2"
                    >
                      <FaUserCheck /> Verify Now
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default FacultyProfile;