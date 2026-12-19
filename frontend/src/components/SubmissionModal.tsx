import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { SubmissionFormContent, type EditableSubmission } from './SubmissionFormContent';
import './SubmissionModal.css';

interface SubmissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this pending submission instead of creating a new one */
  submission?: EditableSubmission;
  /** Called with the saved submission after an edit */
  onSaved?: (submission: EditableSubmission) => void;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({ open, onOpenChange, submission, onSaved }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[85vh] !flex flex-col !gap-0 p-0 overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b flex-shrink-0">
          <DialogHeader>
            <DialogTitle>{submission ? 'Edit Submission' : 'Submit Reference for Verification'}</DialogTitle>
            <DialogDescription>
              {submission
                ? 'You can change this submission until a verifier reviews it. All fields marked with * are required.'
                : "Help improve Wikipedia's source quality by submitting references for community review. All fields marked with * are required."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="submission-modal-content px-6 py-4 flex-1 min-h-0 overflow-y-scroll">
          <SubmissionFormContent
            // A new key per submission resets the form's values when switching between them
            key={submission?.id ?? 'new'}
            submission={submission}
            onSuccess={(saved) => {
              if (saved) onSaved?.(saved);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
