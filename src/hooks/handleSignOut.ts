import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';

export const useHandleSignOut = () => {
    const { signOut } = useAuth();
    const navigate = useNavigate();

    return useCallback(async () => {
        try {
            await signOut();
        } catch (err) {
            console.error('Error during handleSignOut:', err);
        } finally {
            navigate('/login', { replace: true });
        }
    }, [navigate, signOut]);
};