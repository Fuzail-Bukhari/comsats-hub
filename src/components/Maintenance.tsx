import React from 'react';
import { Wrench, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';

const Maintenance: React.FC = () => {
    const [maintenanceConfig, setMaintenanceConfig] = React.useState<{ enabled: boolean; message: string } | null>(null);
    const [maintenanceUpdatedAt, setMaintenanceUpdatedAt] = React.useState<string | null>(null);
    const [maintenanceError, setMaintenanceError] = React.useState<string>('');

    React.useEffect(() => {
        fetchMaintenanceMode();
    }, []);
    
    const fetchMaintenanceMode = async () => {
        try {
            const { data, error } = await supabase
                .from('website_config')
                .select('config_value, updated_at')
                .eq('config_key', 'is_maintenance_mode')
                .maybeSingle();

            if (error) {
                console.error('Error fetching maintenance mode:', error);
                setMaintenanceError('Failed to fetch maintenance mode: ' + error.message);
                return;
            }

            if (data?.config_value) {
                setMaintenanceConfig(data.config_value);
                setMaintenanceUpdatedAt(data.updated_at || null);
            } else {
                setMaintenanceConfig({ enabled: false, message: 'The website is currently under maintenance. Please check back later.' });
                setMaintenanceUpdatedAt(null);
            }
        } catch (err: any) {
            console.error('Unexpected error fetching maintenance mode:', err);
            setMaintenanceError('Unexpected error fetching maintenance mode: ' + err.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-primaryBg text-textPrimary px-4">
            <motion.div
                className="text-center max-w-2xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
            >
                {/* Icon with animation */}
                <motion.div
                    className="flex justify-center mb-6"
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                    <Wrench className="h-16 w-16 text-accentColor" />
                </motion.div>

                {/* Heading */}
                <h1 className="text-4xl sm:text-5xl font-bold mb-6">
                    Site Under Maintenance
                </h1>

                {/* Description */}
                <p className="text-lg sm:text-xl text-textSecondary mb-8">
                    {maintenanceConfig?.message || 'The website is currently under maintenance. Please check back later.'}
                </p>

                {/* Countdown or Status */}
                <div className="bg-secondaryBg p-6 rounded-lg shadow-md inline-block">
                    <div className="flex items-center justify-center gap-3">
                        <Clock className="h-6 w-6 text-textSecondary" />
                        <span className="text-lg font-medium text-textPrimary">
                            Estimated Time: 1 Hour
                        </span>
                    </div>
                </div>

                {/* Additional Info */}
                <p className="mt-8 text-sm text-textSecondary">
                    For urgent inquiries, please contact{' '}
                    <a
                        href="mailto:salmanahmadyt@gmail.com"
                        className="text-accentColor hover:text-accentColorHover underline"
                    >
                        salmanahmadyt@gmail.com
                    </a>
                    .
                </p>
            </motion.div>
        </div>
    );
};

export default Maintenance;