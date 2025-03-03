import Button from "./button";
// make this component reusable by passing props, msg and title
interface DailogBoxProps {
    handleCancelRedirect: () => void;
    handleConfirmRedirect: () => void;
    msg: string;
    title: string;
}
// pass the props to the function
export default function DailogBox({ handleCancelRedirect, handleConfirmRedirect, msg, title }: DailogBoxProps) {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-secondaryBg rounded-xl p-6 max-w-md w-full shadow-2xl dialog-animation">
                <h2 className="text-xl font-semibold text-textPrimary mb-4"> {title}</h2>
                <p className="text-textSecondary mb-6">
                    {msg}
                </p>
                <div className="flex justify-end space-x-4">
                    <Button
                        variant="secondary"
                        onClick={handleCancelRedirect}
                        className="px-6 py-2"
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleConfirmRedirect}
                        className="px-6 py-2"
                    >
                        Continue
                    </Button>
                </div>
            </div>
        </div >
    );
}
