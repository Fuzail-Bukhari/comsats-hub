import { useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
export const handleSignOut = async () => {
    const { signOut } = useAuth();
    const navigate = useNavigate();
    try {
        await signOut();
        navigate('/login');
    } catch (err) {
        console.error('Error during handleSignOut:', err);
        navigate('/login');
    }
};