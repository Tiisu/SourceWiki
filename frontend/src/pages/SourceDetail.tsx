
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  BookOpen,
  Copy,
  Calendar,
  User,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { submissionApi } from "../lib/api";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { toast } from "sonner";

interface Submission {
  id: string;
  url: string;
  title: string;
  publisher: string;
  country: string;
  category: string;
  status: string;
  credibility?: string;
  reliability?: string;
  wikipediaArticle?: string;
  verifierNotes?: string;
  verifiedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  submitter?: {
    username?: string;
    country?: string;
  };
  verifier?: {
    username?: string;
  };
}

export const SourceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const loadSubmission = async () => {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setNotFound(false);

        const response = await submissionApi.getById(id);

        if (response.success && response.submission) {
          setSubmission(response.submission);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.toLowerCase().includes("not found")
        ) {
          setNotFound(true);
        } else {
          toast.error("Failed to load source details");
        }
      } finally {
        setLoading(false);
      }
    };

    loadSubmission();
  }, [id]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Source link copied successfully");
    } catch {
      toast.error("Unable to copy link");
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Not available";

    return parsedDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-600">Loading source details...</p>
      </div>
    );
  }

  if (notFound || !submission) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <AlertCircle className="h-16 w-16 text-gray-400 mb-4" />
        <h1 className="text-2xl font-bold mb-2">Source Not Found</h1>
        <p className="text-gray-600 mb-6">
          The source you are looking for does not exist or may have been removed.
        </p>
        <Link to="/directory">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Directory
          </Button>
        </Link>
      </div>
    );
  }

  const credibility =
    submission.credibility || submission.reliability || "Not assessed";

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <Link to="/directory">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Directory
          </Button>
        </Link>

        <Button variant="outline" size="sm" onClick={copyLink}>
          <Copy className="h-4 w-4 mr-2" />
          Copy Link
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="outline" className="capitalize">
              {submission.status}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {credibility}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {submission.category}
            </Badge>
          </div>

          <CardTitle className="text-2xl md:text-3xl">
            {submission.title}
          </CardTitle>

          <CardDescription className="text-base">
            Published by {submission.publisher}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Submitted by</p>
                <p className="font-medium">
                  {submission.submitter?.username || "Unknown"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Verified by</p>
                <p className="font-medium">
                  {submission.verifier?.username || "Not verified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Date submitted</p>
                <p className="font-medium">
                  {formatDate(submission.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Date verified</p>
                <p className="font-medium">
                  {formatDate(submission.verifiedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t pt-5">
            <p className="text-sm text-gray-500 mb-1">Country</p>
            <p className="font-medium">{submission.country}</p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <a
                href={submission.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Visit Original Source
              </a>
            </Button>

            {submission.wikipediaArticle && (
              <Button variant="outline" asChild>
                <a
                  href={submission.wikipediaArticle}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <BookOpen className="h-4 w-4 mr-2" />
                  Wikipedia Article
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {submission.verifierNotes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Verifier Notes</CardTitle>
            <CardDescription>
              Review comments provided by the verifier.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 whitespace-pre-wrap">
              {submission.verifierNotes}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
