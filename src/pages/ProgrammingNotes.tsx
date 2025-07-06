import { useState, useEffect } from 'react';
import langData from '../json/languages.json';
import Button from '../components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import DialogBox from '../components/ui/DailogBox';
import { Search, Download, ExternalLink } from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

const ProgrammingNotes = () => {
    const [languages, setLanguages] = useState<{ 
        name: string; 
        icon_url: string; 
        pdf_link: string; 
        category: string 
    }[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showDialog, setShowDialog] = useState(false);
    const [redirectUrl, setRedirectUrl] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    useEffect(() => {
        const fetchLanguages = async () => {
            try {
                // Simulate API call with delay
                await new Promise(resolve => setTimeout(resolve, 800));
                setLanguages(langData);
                setLoading(false);
            } catch (error) {
                setError('Failed to load programming notes. Please try again later.');
                setLoading(false);
            }
        };

        fetchLanguages();
    }, []);

    // Get unique categories
    const categories = ['All', ...new Set(langData.map(lang => lang.category))];

    const filteredLanguages = languages.filter(lang => {
        const matchesSearch = lang.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || lang.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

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

    return (
        <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-10 text-center"
                >
                    <h1 className="text-3xl sm:text-4xl font-bold text-text-primary mb-2">
                        Programming Language Notes
                    </h1>
                    <p className="text-text-secondary max-w-2xl mx-auto">
                        Comprehensive notes and cheat sheets for various programming languages
                    </p>
                </motion.div>

                {/* Search and Filter */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="mb-8"
                >
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-text-secondary" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search languages..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-accent-active focus:border-accent-ring-accent-active transition-all"
                            />
                        </div>
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent-active focus:border-accent-ring-accent-active transition-all"
                        >
                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                    </div>
                </motion.div>

                {/* Loading State */}
                {loading && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, index) => (
                            <div key={index} className="bg-bg-secondary rounded-xl p-6 shadow">
                                <Skeleton height={120} className="mb-4" />
                                <Skeleton height={40} />
                            </div>
                        ))}
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-status-error-bg text-status-error-text p-4 rounded-lg border border-status-error-hover text-center"
                    >
                        {error}
                    </motion.div>
                )}

                {/* Empty State */}
                {!loading && !error && filteredLanguages.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-12 bg-bg-secondary rounded-xl border border-dashed border-bg-tertiary-ring-accent-active"
                    >
                        <p className="text-text-secondary text-lg">
                            No languages found matching your search
                        </p>
                        <button
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedCategory('All');
                            }}
                            className="mt-4 text-accent hover:text-accent-hover font-medium"
                        >
                            Clear filters
                        </button>
                    </motion.div>
                )}

                {/* Language Grid */}
                <AnimatePresence>
                    {!loading && !error && filteredLanguages.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        >
                            {filteredLanguages.map((language, index) => (
                                <motion.div
                                    key={index}
                                    className="bg-bg-secondary rounded-xl p-6 shadow-lg hover:shadow-xl transition-all border border-bg-tertiary"
                                    whileHover={{ y: -5 }}
                                    whileTap={{ scale: 0.98 }}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: index * 0.05, type: 'spring' }}
                                >
                                    <div className="flex flex-col items-center mb-4">
                                        <motion.div
                                            whileHover={{ rotate: 5, scale: 1.1 }}
                                            className="mb-3"
                                        >
                                            <img
                                                src={language.icon_url}
                                                alt={language.name}
                                                className="w-20 h-20 aspect-square object-contain"
                                            />
                                        </motion.div>
                                        <h2 className="text-xl font-semibold text-text-primary text-center">
                                            {language.name}
                                        </h2>
                                        <span className="text-xs text-text-secondary bg-bg-tertiary px-2 py-1 rounded-full mt-1">
                                            {language.category}
                                        </span>
                                    </div>
                                    <motion.div
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.97 }}
                                    >
                                        <Button
                                            variant="primary"
                                            className="w-full flex items-center justify-center gap-2"
                                            onClick={() => handleExternalLinkClick(language.pdf_link)}
                                        >
                                            <Download className="h-4 w-4" />
                                            Download Notes
                                        </Button>
                                    </motion.div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Footer */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-12 text-center text-text-secondary"
                >
                    <p className="mb-2">Notes provided by</p>
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            handleExternalLinkClick('https://www.codewithharry.com/notes/');
                        }}
                        className="text-accent hover:text-accent-hover font-medium flex items-center justify-center gap-1 mx-auto"
                    >
                        CodeWithHarry
                        <ExternalLink className="h-4 w-4" />
                    </button>
                </motion.div>
            </div>

            {/* Custom Dialog Box */}
            <AnimatePresence>
                {showDialog && (
                    <DialogBox
                        handleCancelRedirect={handleCancelRedirect}
                        handleConfirmRedirect={handleConfirmRedirect}
                        title="External Link Warning"
                        msg="You are about to visit an external website. Do you want to continue?"
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default ProgrammingNotes;