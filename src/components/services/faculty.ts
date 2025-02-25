import { supabase } from "../../lib/supabase";
import { Review, Faculty } from "../../interface/types";

export const fetchFaculty = async (id: string, setFaculty: (faculty: Faculty | null) => void, setLoading: (loading: boolean) => void) => {
  try {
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

    if (error) throw error;
    setFaculty(data);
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


export const fetchReviews = async (id: string, userId: string | null, setReviews: (reviews: Review[]) => void, setUserReview: (review: Review | null) => void) => {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*, profiles!inner(full_name, avatar_url)')
      .eq('faculty_id', id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    setReviews(data || []);
    const userReview = data.find((review: Review) => review.user_id === userId);
    setUserReview(userReview || null);
  } catch (err: any) {
    console.error('Error fetching reviews:', err.message);
  }
};

export const fetchUserId = async (setUserId: (userId: string | null) => void) => {
  const { data: user } = await supabase.auth.getUser();
  if (user && user.user) {
    setUserId(user.user.id);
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
    console.error('Error fetching reviews:', fetchError);
    return;
  }

  const numericRatings = allReviews.map(review => Number(review.rating));
  const totalRating = numericRatings.reduce((acc, rating) => acc + rating, 0);
  const reviewCount = numericRatings.length;
  const avgRating = reviewCount > 0 ? totalRating / reviewCount : null;

  // Prevent inserting a null faculty_id or empty rating data
  if (avgRating === null) {
    console.warn(`No reviews left for faculty_id: ${id}, skipping rating update.`);
    await supabase
      .from('faculty_ratings')
      .delete()
      .eq('faculty_id', id);
    return;
  }

  const { error: updateError } = await supabase
    .from('faculty_ratings')
    .upsert({ faculty_id: id, total_rating: totalRating, review_count: reviewCount, avg_rating: avgRating });

  if (updateError) {
    console.error('Error updating faculty ratings:', updateError);
  }
};


export const handleReviewSubmit = async (id: string, userId: string | null, newReview: { rating: number, comment: string }, userReview: Review | null, setNewReview: (review: { rating: number, comment: string }) => void, fetchFaculty: () => void, fetchReviews: () => void) => {
  if (!userId) {
    console.error('User not authenticated');
    return;
  }

  if (newReview.rating < 1 || newReview.rating > 5) {
    console.error('Rating must be between 1 and 5');
    return;
  }

  try {
    let data: Review[] | null = null;
    let error: any;
    if (userReview) {
      // Update existing review
      ({ data, error } = await supabase
        .from('reviews')
        .update({ rating: newReview.rating, comment: newReview.comment })
        .eq('id', userReview.id)
        .select());
    } else {
      // Insert new review
      ({ data, error } = await supabase
        .from('reviews')
        .insert([{ faculty_id: id, user_id: userId, rating: newReview.rating, comment: newReview.comment }])
        .select());
    }

    if (error) {
      console.error('Error inserting/updating review:', error.message);
      throw error;
    }

    if (data && data.length > 0) {
      setNewReview({ rating: 0, comment: '' });

      // Update the faculty rating
      try {
        await updateFacultyRating(id);
      } catch (error) {
        console.error('Error updating faculty rating:', error);
      }

      // Fetch updated faculty data and reviews
      await fetchFaculty();
      await fetchReviews();
    } else {
      throw new Error('No data returned');
    }
  } catch (err: any) {
    console.error('Error submitting review:', err.message);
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
      throw new Error("Invalid facultyId or review id");
    }

    console.log(`Deleting review with id: ${review.id} for facultyId: ${facultyId}`);

    // Delete the review first
    const { error: reviewError } = await supabase
      .from("reviews")
      .delete()
      .eq("id", review.id);

    if (reviewError) throw reviewError;

    // Check if there are any remaining reviews for the faculty
    const { data: remainingReviews, error: remainingReviewsError } = await supabase
      .from("reviews")
      .select("id")
      .eq("faculty_id", facultyId);

    if (remainingReviewsError) throw remainingReviewsError;

    console.log(`Remaining reviews for facultyId ${facultyId}:`, remainingReviews);

    // If no reviews left, delete faculty_ratings to avoid null constraint error
    if (!remainingReviews || remainingReviews.length === 0) {
      console.log(`No remaining reviews for facultyId ${facultyId}, deleting faculty_ratings`);
      const { error: deleteRatingError } = await supabase
        .from("faculty_ratings")
        .delete()
        .eq("faculty_id", facultyId);

      if (deleteRatingError) throw deleteRatingError;
    } else {
      // Update faculty ratings only if reviews exist
      console.log(`Updating faculty ratings for facultyId ${facultyId}`);
      await updateFacultyRating(facultyId);
    }

    setUserReview(null);
    await fetchFaculty();
    await fetchReviews();
  } catch (error) {
    console.error("Error deleting review:", error);
    throw error;
  }
};