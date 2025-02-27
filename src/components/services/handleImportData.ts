import deptData from '../../json/dept.json';
import { supabase } from '../../lib/supabase';

export const handleImportData = async () => {
    try {
        const formattedData = deptData.map((faculty: any) => ({
            name: faculty.name,
            designation: faculty.designation,
            department: faculty.department,
            image_url: faculty.image_url,
            research_interests: faculty.research_interests.split(',').map((interest: string) => interest.trim()),
            hecapproved: faculty.hecapproved === "HEC Approved PhD Supervisor",
            profilelink: faculty.profilelink,
        }));

        const { data, error } = await supabase
            .from('faculties')
            .insert(formattedData);

        if (error) {
            console.error('Error inserting data:', error);
            throw error;
        }

        console.log('Data imported successfully:', data);
    } catch (err: any) {
        console.error('Error importing data:', err);
    }
};