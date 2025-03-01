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
    // console.log(`Fetching reviews for faculty ID: ${id}, user ID: ${userId}`);
    const { data, error } = await supabase
      .from('reviews')
      .select('*, profiles(full_name, avatar_url)') // Explicitly specify the join fields
      .eq('faculty_id', id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error.message);
      throw error;
    }

    // console.log('Fetched reviews data:', data);
    setReviews(data || []);
    const userReview = data.find((review: Review) => review.user_id === userId);
    // console.log('User review found:', userReview);
    setUserReview(userReview || null);
  } catch (err: any) {
    console.error('Error fetching reviews:', err.message);
  }
};

export const fetchUserId = async (setUserId: (userId: string | null) => void) => {
  try {
    const { data: user } = await supabase.auth.getUser();
    // console.log('Fetching user ID, user data:', user);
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

export const handleReviewSubmit = async (
  id: string, // faculty_id
  userId: string | null,
  newReview: { rating: number; comment: string },
  userReview: Review | null, // Existing review if updating
  setNewReview: (review: { rating: number; comment: string }) => void,
  fetchFaculty: () => void,
  fetchReviews: () => void
) => {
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
        .update({ rating: newReview.rating, comment: newReview.comment, status: 'pending' })
        .eq('id', userReview.id)
        .select());
    } else {
      // Insert new review
      ({ data, error } = await supabase
        .from('reviews')
        .insert([{ faculty_id: id, user_id: userId, rating: newReview.rating, comment: newReview.comment, status: 'pending' }])
        .select());
    }

    if (error) {
      console.error('Error inserting/updating review:', error.message);
      throw error;
    }

    if (data && data.length > 0) {
      // console.log('Review submitted/updated successfully:', data[0]);
      setNewReview({ rating: 0, comment: '' });
      await fetchFaculty(); // Ensure faculty ratings are updated
      await fetchReviews();
      await updateFacultyRating(id); // Update faculty ratings after review change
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