// Test database connection and check if columns exist
import { supabase } from '../lib/supabase';

export const testDatabaseColumns = async () => {
  try {
    
    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from('papers')
      .select('id')
      .limit(1);

    if (connectionError) {
      console.error('Database connection error:', connectionError);
      return false;
    }

    // Test if new columns exist by trying to select them
    const { data: columnTest, error: columnError } = await supabase
      .from('papers')
      .select('id, faculty_id, paper_type')
      .limit(1);

    if (columnError) {
      console.error('Column test error:', columnError);
      return false;
    }
    return true;

  } catch (error) {
    console.error('Database test error:', error);
    return false;
  }
};

// Test faculties table
export const testFacultiesTable = async () => {
  try {
    
    const { data, error } = await supabase
      .from('faculties')
      .select('id, name, department')
      .limit(5);

    if (error) {
      console.error('Faculties table error:', error);
      return false;
    }
    return true;

  } catch (error) {
    console.error('Faculties test error:', error);
    return false;
  }
};
