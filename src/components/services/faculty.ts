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
    const { data: allReviews, error: fetchError } = await supabase
        .from('reviews')
        .select('rating')
        .eq('faculty_id', id);

    if (fetchError) throw fetchError;

    const totalRating = allReviews.reduce((acc, review) => acc + review.rating, 0);
    const reviewCount = allReviews.length;
    const avgRating = totalRating / reviewCount;

    const { error: updateError } = await supabase
        .from('faculty_ratings')
        .upsert({ faculty_id: id, total_rating: totalRating, review_count: reviewCount, avg_rating: avgRating });

    if (updateError) throw updateError;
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
            await updateFacultyRating(id);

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
    // Delete the review from the reviews table
    const { error: reviewError } = await supabase
      .from('reviews')
      .delete()
      .eq('id', review.id);

    if (reviewError) {
      throw reviewError;
    }

    // Check if there are any reviews left for the faculty
    const { data: remainingReviews, error: remainingReviewsError } = await supabase
      .from('reviews')
      .select('id')
      .eq('faculty_id', facultyId);

    if (remainingReviewsError) {
      throw remainingReviewsError;
    }

    if (remainingReviews.length === 0) {
      // Delete the corresponding entry from the faculty_ratings table
      const { error: ratingError } = await supabase
        .from('faculty_ratings')
        .delete()
        .eq('faculty_id', facultyId);

      if (ratingError) {
        throw ratingError;
      }
    } else {
      // Update the faculty_ratings table
      const { error: updateRatingError } = await supabase
        .rpc('update_faculty_ratings', { faculty_id: facultyId });

      if (updateRatingError) {
        throw updateRatingError;
      }
    }

    setUserReview(null);
    fetchFaculty();
    fetchReviews();
  } catch (error) {
    console.error('Error deleting review and updating faculty rating:', error);
  }
};