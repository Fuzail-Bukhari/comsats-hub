import { useState, useEffect } from 'react';
import langData from '../json/languages.json';
import Button from '../components/ui/button';
import { motion } from 'framer-motion';
import DailogBox from '../components/ui/DailogBox';

const ProgrammingNotes = () => {
    const [languages, setLanguages] = useState<{ name: string; icon_url: string; pdf_link: string; category: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showDialog, setShowDialog] = useState(false);
    const [redirectUrl, setRedirectUrl] = useState('');

    useEffect(() => {
        const fetchLanguages = async () => {
            try {
                // Simulate API call
                setTimeout(() => {
                    setLanguages(langData);
                    setLoading(false);
                }, 1000);
            } catch (error) {
                setError('An error occurred while fetching the data');
                setLoading(false);
            }
        };

        fetchLanguages();
    }, []);

    const filteredLanguages = languages.filter(lang =>
        lang.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleExternalLinkClick = (url: string) => {
        setRedirectUrl(url);
        setShowDialog(true);
    };

    const handleConfirmRedirect = () => {
        setShowDialog(false);
        window.open(redirectUrl, '_blank');
    };

    const handleCancelRedirect = () => {
        setShowDialog(false);
        setRedirectUrl('');
    };

    // add a delay for 10 seconds
    setTimeout(() => {
        if (filteredLanguages.length === 0) {
            <div className="text-center text-textSecondary mt-8">
                No languages found matching your search
            </div>
        }
    }, 10000);

    return (
        <div className="flex flex-col items-center min-h-screen bg-primaryBg py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto flex-1 w-full">
                <h1 className="text-3xl font-bold text-textPrimary mb-8">Programming Language Notes</h1>

                {/* Language Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredLanguages.map((language, index) => (
                        <motion.div key={index} className="bg-secondaryBg rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ delay: index * 0.05 }}
                        >
                            <div className="flex flex-col items-center mb-4">
                                <img
                                    src={language.icon_url}
                                    alt={language.name}
                                    className="w-20 h-20 mb-2 aspect-square object-contain"
                                />
                                <h2 className="text-xl font-semibold text-textPrimary">{language.name}</h2>
                            </div>
                            <Button
                                variant="primary"
                                className="w-full">
                                <a href={language.pdf_link} target="_blank" rel="noopener noreferrer">
                                    View PDF
                                </a>
                            </Button>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Credit link with confirmation dialog */}
            <a
                href="#"
                onClick={(e) => {
                    e.preventDefault();
                    handleExternalLinkClick('https://www.codewithharry.com/notes/');
                }}
                className="text-center mt-8 text-textSecondary hover:text-accentColor transition-colors"
            >
                Notes provided by CodeWithHarry
            </a>

            {/* Custom Dialog Box */}
            {showDialog && (
                <DailogBox
                    handleCancelRedirect={handleCancelRedirect}
                    handleConfirmRedirect={handleConfirmRedirect}
                    title="External Link Warning"
                    msg="You are about to visit an external website. Do you want to continue?"
                />
            )}
        </div>
    );
};

export default ProgrammingNotes;