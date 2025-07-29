import { supabase } from "../../lib/supabase";
import { Review, Faculty } from "../../interface/types";

export const fetchFaculty = async (
  id: string,
  setFaculty: (faculty: Faculty | null) => void,
  setLoading: (loading: boolean) => void
) => {
  try {
    // console.log('Fetching faculty for ID:', id);
    const { data, error } = await supabase
      .from('faculties')
      .select(`
        *,
        faculty_ratings (
          avg_rating,
          review_count
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching faculty:', error.message);
      throw error;
    }

    // If no faculty_ratings exist, default to 0
    const facultyData = {
      ...data,
      faculty_ratings: data.faculty_ratings || { avg_rating: 0, review_count: 0 },
    };
    setFaculty(facultyData);
  } catch (err: any) {
    console.error('Error fetching faculty:', err.message);
  } finally {
    setLoading(false);
  }
};

export const fetchFaculties = async (): Promise<Faculty[]> => {
  try {
    const { data, error } = await supabase
      .from('faculties')
      .select(`
          *,
          faculty_ratings (
            avg_rating,
            review_count
          )
        `);

    if (error) throw error;
    return data;
  } catch (err: any) {
    console.error('Error fetching faculties:', err.message);
    return [];
  }
};

export const fetchReviews = async (
  id: string,
  userId: string | null,
  setReviews: (reviews: Review[]) => void,
  setUserReview: (review: Review | null) => void
) => {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*, profiles(full_name, avatar_url)') // Explicitly specify the join fields
      .eq('faculty_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error.message);
      throw error;
    }

    setReviews(data || []);
    const userReview = data?.find((review: Review) => review.user_id === userId);
    setUserReview(userReview || null);
  } catch (err: any) {
    console.error('Error fetching reviews:', err.message);
  }
};

export const fetchUserId = async (setUserId: (userId: string | null) => void) => {
  try {
    const { data: user } = await supabase.auth.getUser();
    if (user && user.user) {
      setUserId(user.user.id);
    } else {
      setUserId(null);
      console.warn('No user found in session');
    }
  } catch (err: any) {
    console.error('Error fetching user ID:', err.message);
    setUserId(null);
  }
};

export const updateFacultyRating = async (id: string) => {
  if (!id) {
    console.error("Invalid faculty_id provided to updateFacultyRating.");
    return;
  }

  const { data: allReviews, error: fetchError } = await supabase
    .from('reviews')
    .select('rating')
    .eq('faculty_id', id);

  if (fetchError) {
    console.error('Error fetching reviews for rating update:', fetchError);
    return;
  }

  const numericRatings = allReviews.map(review => Number(review.rating));
  const totalRating = numericRatings.reduce((acc, rating) => acc + rating, 0);
  const reviewCount = numericRatings.length;
  const avgRating = reviewCount > 0 ? totalRating / reviewCount : 0; // Default to 0 if no reviews

  // console.log('Updating faculty rating for ID:', id, 'with avgRating:', avgRating, 'reviewCount:', reviewCount);

  const { error: updateError } = await supabase
    .from('faculty_ratings')
    .upsert({ faculty_id: id, total_rating: totalRating, review_count: reviewCount, avg_rating: avgRating });

  if (updateError) {
    console.error('Error updating faculty ratings:', updateError);
  }
};

interface DetailedReviewData {
  rating: number;
  teaching_clarity: number | null;
  grading_fairness: number | null;
  course_engagement: number | null;
  availability_support: number | null;
  punctuality: number | null;
  assignment_load: number | null;
  exam_relevance: number | null;
  tags: string[];
  is_anonymous: boolean;
}

export const handleReviewSubmit = async (
  id: string, // faculty_id
  userId: string | null,
  newReview: DetailedReviewData,
  userReview: Review | null, // Existing review if updating
  setNewReview: (review: DetailedReviewData) => void,
  fetchFaculty: () => void,
  fetchReviews: () => void
) => {
  if (!userId) {
    console.error('User not authenticated');
    throw new Error('User not authenticated');
  }

  if (newReview.rating < 1 || newReview.rating > 5) {
    console.error('Rating must be between 1 and 5');
    throw new Error('Rating must be between 1 and 5');
  }

  try {
    let data: Review[] | null = null;
    let error: any;
    
    if (userReview) {
      // Update existing review
      console.log('Updating existing review with ID:', userReview.id);
      ({ data, error } = await supabase
        .from('reviews')
        .update({ 
          rating: newReview.rating,
          teaching_clarity: newReview.teaching_clarity,
          grading_fairness: newReview.grading_fairness,
          course_engagement: newReview.course_engagement,
          availability_support: newReview.availability_support,
          punctuality: newReview.punctuality,
          assignment_load: newReview.assignment_load,
          exam_relevance: newReview.exam_relevance,
          tags: newReview.tags,
          is_anonymous: newReview.is_anonymous
        })
        .eq('id', userReview.id)
        .select());
    } else {
      // Insert new review
      console.log('Inserting new review for faculty:', id);
      ({ data, error } = await supabase
        .from('reviews')
        .insert([{ 
          faculty_id: id, 
          user_id: userId, 
          rating: newReview.rating,
          teaching_clarity: newReview.teaching_clarity,
          grading_fairness: newReview.grading_fairness,
          course_engagement: newReview.course_engagement,
          availability_support: newReview.availability_support,
          punctuality: newReview.punctuality,
          assignment_load: newReview.assignment_load,
          exam_relevance: newReview.exam_relevance,
          tags: newReview.tags,
          is_anonymous: newReview.is_anonymous
        }])
        .select());
    }

    if (error) {
      console.error('Error inserting/updating review:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (data && data.length > 0) {
      console.log('Review submitted/updated successfully:', data[0]);
    } else {
      console.log('Review operation completed, refreshing data...');
    }

    // Reset the form
    setNewReview({ 
      rating: 0,
      teaching_clarity: null,
      grading_fairness: null,
      course_engagement: null,
      availability_support: null,
      punctuality: null,
      assignment_load: null,
      exam_relevance: null,
      tags: [],
      is_anonymous: false
    });
    
    // Refresh the data
    await fetchFaculty(); // Ensure faculty ratings are updated
    await fetchReviews();
    await updateFacultyRating(id); // Update faculty ratings after review change
    
  } catch (err: any) {
    console.error('Error submitting review:', err.message);
    throw err; // Re-throw the error so the UI can handle it
  }
};

export const handleReviewDelete = async (
  facultyId: string,
  review: Review,
  setUserReview: React.Dispatch<React.SetStateAction<Review | null>>,
  fetchFaculty: () => void,
  fetchReviews: () => void
) => {
  try {
    if (!facultyId || !review.id) {
      throw new Error('Invalid facultyId or review id');
    }

    // console.log(`Deleting review with id: ${review.id} for facultyId: ${facultyId}`);

    const { error: reviewError } = await supabase
      .from('reviews')
      .delete()
      .eq('id', review.id);

    if (reviewError) throw reviewError;

    setUserReview(null);
    // Fetch updated data to refresh UI
    await fetchFaculty();
    await fetchReviews();
    await updateFacultyRating(facultyId); // Update faculty ratings after deletion
  } catch (error) {
    console.error('Error deleting review:', error);
    throw error;
  }
};