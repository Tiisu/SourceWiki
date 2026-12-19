import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { COUNTRIES } from '../lib/mock-data';
import { FlagIcon } from './FlagIcon';
import { submissionApi } from '../lib/api';
import { toast } from 'sonner';
import { Upload, Link2, FileText, CheckCircle, AlertCircle, Save } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { useAuth } from '../lib/auth-context';

type Category = 'primary' | 'secondary' | 'unreliable';

/** A pending submission being edited: the fields the form shows */
export interface EditableSubmission {
  id: string;
  url: string;
  title: string;
  publisher: string;
  country: string;
  category: Category;
  wikipediaArticle?: string | null;
  fileType?: 'url' | 'pdf';
  fileName?: string | null;
}

interface SubmissionFormContentProps {
  /** Edit this pending submission instead of creating a new one */
  submission?: EditableSubmission;
  /** Called with the saved submission when editing */
  onSuccess?: (submission?: EditableSubmission) => void;
  onCancel?: () => void;
}

export const SubmissionFormContent: React.FC<SubmissionFormContentProps> = ({ submission, onSuccess, onCancel }) => {
  const isEditing = Boolean(submission);
  const [submissionType, setSubmissionType] = useState<'url' | 'pdf'>(submission?.fileType ?? 'url');
  const [url, setUrl] = useState(submission?.url ?? '');
  const [title, setTitle] = useState(submission?.title ?? '');
  const [publisher, setPublisher] = useState(submission?.publisher ?? '');
  const [country, setCountry] = useState(submission?.country ?? '');
  const [category, setCategory] = useState<Category>(submission?.category ?? 'secondary');
  const [wikipediaArticle, setWikipediaArticle] = useState(submission?.wikipediaArticle ?? '');
  const [fileName, setFileName] = useState(submission?.fileName ?? '');
  const [loading, setLoading] = useState(false);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    id: string;
    title: string;
    status: string;
    url: string;
    submitter?: string;
  } | null>(null);

  const resetForm = () => {
    setSubmissionType('url');
    setUrl('');
    setTitle('');
    setPublisher('');
    setCountry('');
    setCategory('secondary');
    setWikipediaArticle('');
    setFileName('');
    setDuplicateWarning(null);
  };

  // Check for duplicate URLs with debouncing
  const checkDuplicate = async (urlToCheck: string) => {
    if (!urlToCheck.trim() || isEditing) return;

    try {
      if (!validateUrl(urlToCheck)) return; // Skip check if URL is invalid

      setCheckingDuplicate(true);
      const response = await submissionApi.checkDuplicate(urlToCheck);
      
      if (response.success && response.isDuplicate && response.existingSubmission) {
        setDuplicateWarning(response.existingSubmission);
      } else {
        setDuplicateWarning(null);
      }
    } catch (error) {
      // Silent fail on duplicate check - don't block submission
      console.error('Duplicate check failed:', error);
      setDuplicateWarning(null);
    } finally {
      setCheckingDuplicate(false);
    }
  };

  // Debounced URL change handler
  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    setDuplicateWarning(null);
    
    // Debounce the duplicate check
    const timeoutId = setTimeout(() => {
      checkDuplicate(newUrl);
    }, 800);

    return () => clearTimeout(timeoutId);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      if (file.type !== 'application/pdf') {
        toast.error('Only PDF files are allowed');
        return;
      }
      setFileName(file.name);
    }
  };

  const validateUrl = (urlString: string): boolean => {
    try {
      new URL(urlString);
      return true;
    } catch {
      return false;
    }
  };

  // Only these fields can change once submitted: the API keeps the source and
  // country fixed so the duplicate check and the country's verifiers still apply
  const handleUpdate = async () => {
    if (!submission) return;

    if (!title.trim() || !publisher.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (wikipediaArticle.trim() && !validateUrl(wikipediaArticle.trim())) {
      toast.error('Please enter a valid Wikipedia article URL');
      return;
    }

    setLoading(true);

    try {
      const response = await submissionApi.update(submission.id, {
        title: title.trim(),
        publisher: publisher.trim(),
        category,
        wikipediaArticle: wikipediaArticle.trim() || null,
      });

      if (response.success) {
        toast.success('Submission updated');
        onSuccess?.(response.submission);
      } else {
        toast.error(response.message || 'Could not save your changes. Please try again.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not save your changes. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      await handleUpdate();
      return;
    }

    // Validation
    if (submissionType === 'url' && !validateUrl(url)) {
      toast.error('Please enter a valid URL');
      return;
    }

    if (submissionType === 'pdf' && !fileName) {
      toast.error('Please upload a PDF file');
      return;
    }

    if (!country) {
      toast.error('Please select a country');
      return;
    }

    if (!title || !publisher) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      const response = await submissionApi.create({
        url: submissionType === 'url' ? url : `https://uploads.wikisource.org/${fileName}`,
        title,
        publisher,
        country: country, // Send country code, not name
        category,
        wikipediaArticle: wikipediaArticle || undefined,
        fileType: submissionType,
        fileName: submissionType === 'pdf' ? fileName : undefined,
      });

      if (response.success) {
        toast.success('Reference submitted successfully!');
        
        resetForm();
        
        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast.error(response.message || 'Submission failed. Please try again.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Submission failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-2">
      {isEditing ? (
        <div className="space-y-2">
          <Label>{submissionType === 'pdf' ? 'PDF File' : 'Source URL'}</Label>
          <div className="flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm break-all">
            {submissionType === 'pdf' ? (
              <FileText className="h-4 w-4 flex-shrink-0" />
            ) : (
              <Link2 className="h-4 w-4 flex-shrink-0" />
            )}
            <span>{submissionType === 'pdf' ? fileName || url : url}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            The source and country can't be changed. To change them, delete this submission and submit it again.
          </p>
        </div>
      ) : (
      <>
      {/* Submission Type */}
      <div className="space-y-2">
        <Label>Submission Type *</Label>
        <RadioGroup
          value={submissionType}
          onValueChange={(value: string) => setSubmissionType(value as 'url' | 'pdf')}
          className="flex space-x-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="url" id="type-url" />
            <Label htmlFor="type-url" className="cursor-pointer flex items-center space-x-2">
              <Link2 className="h-4 w-4" />
              <span>URL</span>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="pdf" id="type-pdf" />
            <Label htmlFor="type-pdf" className="cursor-pointer flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>PDF Upload</span>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* URL or File Upload */}
      {submissionType === 'url' ? (
        <div className="space-y-2">
          <Label htmlFor="url">Source URL *</Label>
          <Input
            id="url"
            type="url"
            placeholder="https://example.com/article"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            required
          />
          {checkingDuplicate && (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Upload className="h-3 w-3 animate-spin" />
              Checking for duplicates...
            </p>
          )}
          {duplicateWarning && (
            <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-900/10">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                <div className="space-y-1">
                  <p className="font-medium">This URL has already been submitted</p>
                  <p className="text-sm">
                    <strong>Title:</strong> {duplicateWarning.title}
                  </p>
                  <p className="text-sm">
                    <strong>Status:</strong> {duplicateWarning.status}
                    {duplicateWarning.submitter && ` • Submitted by ${duplicateWarning.submitter}`}
                  </p>
                  <a
                    href={`/submission/${duplicateWarning.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 dark:text-blue-400 underline hover:no-underline"
                  >
                    View existing submission →
                  </a>
                </div>
              </AlertDescription>
            </Alert>
          )}
          <p className="text-sm text-muted-foreground">
            Enter the complete URL of the reference source
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="file">Upload PDF File (Max 10MB) *</Label>
          <div className="flex items-center space-x-4">
            <Input
              id="file"
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="cursor-pointer"
            />
            {fileName && (
              <div className="flex items-center space-x-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span>{fileName}</span>
              </div>
            )}
          </div>
        </div>
      )}

      </>
      )}

      {/* Title */}
      <div className="space-y-2">
        <Label htmlFor="title">Reference Title *</Label>
        <Input
          id="title"
          type="text"
          placeholder="Article or document title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      {/* Publisher */}
      <div className="space-y-2">
        <Label htmlFor="publisher">Publisher/Source *</Label>
        <Input
          id="publisher"
          type="text"
          placeholder="e.g., Nature, BBC, arXiv"
          value={publisher}
          onChange={(e) => setPublisher(e.target.value)}
          required
        />
      </div>

      {/* Country */}
      <div className="space-y-2">
        <Label htmlFor="country">Country of Origin *</Label>
        <Select value={country} onValueChange={setCountry} disabled={isEditing}>
          <SelectTrigger id="country">
            <SelectValue placeholder="Select country" />
          </SelectTrigger>
          <SelectContent>
            {COUNTRIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                <div className="flex items-center gap-2">
                  <FlagIcon countryCode={c.code} countryName={c.name} size="sm" />
                  <span>{c.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          Country-based verifiers will review this submission
        </p>
      </div>

      {/* Category */}
      <div className="space-y-3">
        <Label>Source Category *</Label>
        <RadioGroup
          value={category}
          onValueChange={(value: string) => setCategory(value as 'primary' | 'secondary' | 'unreliable')}
          className="space-y-3"
        >
          <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
            <RadioGroupItem value="primary" id="cat-primary" className="mt-1" />
            <Label htmlFor="cat-primary" className="cursor-pointer flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xl">📗</span>
                <span>Primary Source</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Original research, historical documents, raw data
              </p>
            </Label>
          </div>

          <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
            <RadioGroupItem value="secondary" id="cat-secondary" className="mt-1" />
            <Label htmlFor="cat-secondary" className="cursor-pointer flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xl">📘</span>
                <span>Secondary Source</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Analysis, commentary, scholarly reviews
              </p>
            </Label>
          </div>

          <div className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
            <RadioGroupItem value="unreliable" id="cat-unreliable" className="mt-1" />
            <Label htmlFor="cat-unreliable" className="cursor-pointer flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xl">🚫</span>
                <span>Potentially Unreliable</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Questionable editorial standards, unverified claims
              </p>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Wikipedia Article (Optional) */}
      <div className="space-y-2">
        <Label htmlFor="wikipedia">Wikipedia Article URL (Optional)</Label>
        <Input
          id="wikipedia"
          type="url"
          placeholder="https://en.wikipedia.org/wiki/Article_name"
          value={wikipediaArticle}
          onChange={(e) => setWikipediaArticle(e.target.value)}
        />
        <p className="text-sm text-muted-foreground">
          Link to the Wikipedia article where this source is used
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {isEditing
            ? 'Your submission stays pending until a country verifier reviews it.'
            : "By submitting, you confirm this reference meets Wikipedia's verifiability standards. Submissions will be reviewed by country verifiers."}
        </AlertDescription>
      </Alert>

      <div className="flex space-x-4">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? (
            <>
              <Upload className="mr-2 h-4 w-4 animate-pulse" />
              {isEditing ? 'Saving...' : 'Submitting...'}
            </>
          ) : isEditing ? (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Submit Reference
            </>
          )}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
};
