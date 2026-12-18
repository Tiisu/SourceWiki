import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { SubmissionFormContent } from './SubmissionFormContent';
import './SubmissionModal.css';

interface SubmissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[85vh] !flex flex-col !gap-0 p-0 overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b flex-shrink-0">
          <DialogHeader>
            <DialogTitle>Submit Reference for Verification</DialogTitle>
            <DialogDescription>
              Help improve Wikipedia's source quality by submitting references for community review. All fields marked with * are required.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="submission-modal-content px-6 py-4 flex-1 min-h-0 overflow-y-scroll">
          <SubmissionFormContent
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
