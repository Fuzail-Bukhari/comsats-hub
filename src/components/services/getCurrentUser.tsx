import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { User } from '../../interface/profile';

export default function getCurrentUser() {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const { data: user, error } = await supabase.auth.getUser();
                if (error) throw error;

                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user?.user?.id)
                    .single();

                if (profileError) throw profileError;
                setCurrentUser(profile);
            } catch (err: any) {
                setError(err.message);
            }
        }

        fetchCurrentUser();
    }, []);
    return (
        { currentUser, error }
    )
}
