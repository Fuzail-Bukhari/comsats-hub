import { motion, AnimatePresence } from 'framer-motion';
import Button from "./button";
import { X } from 'lucide-react';

interface DialogBoxProps {
    handleCancelRedirect: () => void;
    handleConfirmRedirect: () => void;
    msg: string;
    title: string;
    confirmText?: string;
    cancelText?: string;
    dangerAction?: boolean;
}

export default function DialogBox({ 
    handleCancelRedirect, 
    handleConfirmRedirect, 
    msg, 
    title,
    confirmText = 'Continue',
    cancelText = 'Cancel',
    dangerAction = false
}: DialogBoxProps) {
    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black"
                    onClick={handleCancelRedirect}
                />

                {/* Dialog */}
                <motion.div
                    initial={{ scale: 0.95, y: 20, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.95, y: 20, opacity: 0 }}
                    transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                    className="relative bg-bg-secondary rounded-xl p-6 max-w-md w-full shadow-2xl border border-bg-tertiary z-50"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="dialog-title"
                    aria-describedby="dialog-description"
                >
                    {/* Close Button */}
                    <button
                        onClick={handleCancelRedirect}
                        className="absolute top-4 right-4 p-1 rounded-full text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
                        aria-label="Close dialog"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    {/* Header */}
                    <h2 
                        id="dialog-title"
                        className="text-xl font-semibold text-text-primary mb-3 pr-6"
                    >
                        {title}
                    </h2>

                    {/* Message */}
                    <p 
                        id="dialog-description"
                        className="text-text-secondary mb-6"
                    >
                        {msg}
                    </p>

                    {/* Actions */}
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            onClick={handleCancelRedirect}
                            className="px-4 py-2"
                        >
                            {cancelText}
                        </Button>
                        <Button
                            variant={dangerAction ? "danger" : "primary"}
                            onClick={handleConfirmRedirect}
                            className="px-4 py-2"
                        >
                            {confirmText}
                        </Button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}