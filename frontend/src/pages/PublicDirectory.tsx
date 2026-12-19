import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  COUNTRIES,
  getCountryCode,
  getCategoryIcon,
  getCategoryColor,
  getCountryName,
  getReliabilityColor,
} from "../lib/mock-data";
import { FlagIcon } from "../components/FlagIcon";
import { UserLink, submitterOf } from "../components/UserLink";
import { submissionApi } from "../lib/api";
import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/ui/breadcrumb";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../components/ui/pagination";

interface Submission {
  id: string;
  url: string;
  title: string;
  publisher: string;
  country: string;
  category: string;
  status: string;
  submitter?: any;
  verifier?: any;
  wikipediaArticle?: string;
  verifierNotes?: string;
  verifiedAt?: string | null;
  fileType?: string;
  fileName?: string;
  credibility?: 'credible' | 'unreliable' | null;
  createdAt: string;
  updatedAt: string;
}
import {
  Search,
  Filter,
  ExternalLink,
  Calendar,
  Globe,
  BookOpen,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../components/ui/tooltip";

const formatVerifiedDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

// Only reviewed sources have a credibility rating; pending ones show as not rated
const credibilityIcon = (credibility?: string | null) =>
  credibility === "credible" ? "✅" : credibility === "unreliable" ? "❌" : "⏳";

const credibilityLabel = (credibility?: string | null) =>
  credibility === "credible" ? "Credible" : credibility === "unreliable" ? "Unreliable" : "Not rated";

export const PublicDirectory: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [filterCountry, setFilterCountry] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("approved");
  const [filterReliability, setFilterReliability] = useState<string>("all");
  const [filterMediaType, setFilterMediaType] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date-desc");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [credibleTotal, setCredibleTotal] = useState(0);

  // Filtering, sorting and paging all happen in the API, so they apply to every
  // matching source rather than only the page on screen
  useEffect(() => {
    // Ignore the answer to a request that a newer one has replaced
    let active = true;
    loadSubmissions(() => active);
    return () => {
      active = false;
    };
  }, [
    filterCountry,
    filterCategory,
    filterStatus,
    filterReliability,
    filterMediaType,
    searchQuery,
    sortBy,
    page,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    filterCountry,
    filterCategory,
    filterReliability,
    filterMediaType,
    searchQuery,
    sortBy,
  ]);

  const loadSubmissions = async (isActive: () => boolean) => {
    setLoading(true);
    try {
      const filters = {
        country: filterCountry !== "all" ? filterCountry : undefined,
        category: filterCategory !== "all" ? filterCategory : undefined,
        status: filterStatus !== "all" ? filterStatus : undefined,
        fileType:
          filterMediaType !== "all" ? (filterMediaType as "url" | "pdf") : undefined,
        search: searchQuery || undefined,
      };
      const credibility =
        filterReliability !== "all"
          ? (filterReliability as "credible" | "unreliable")
          : undefined;

      // The Credible count covers every matching source, not only this page.
      // With no reliability filter, ask the API how many of them are credible
      const [response, credibleResponse] = await Promise.all([
        submissionApi.getAll({
          ...filters,
          credibility,
          sort: sortBy as "date-desc" | "date-asc" | "title-asc" | "title-desc",
          page,
          limit: 20,
        }),
        credibility
          ? null
          : submissionApi.getAll({ ...filters, credibility: "credible", page: 1, limit: 1 }),
      ]);

      if (!isActive()) return;
      if (response.success) {
        setSubmissions(response.submissions);
        setTotalPages(response.pages);
        setTotalResults(response.total);
        setCredibleTotal(
          credibility === "credible"
            ? response.total
            : credibility === "unreliable"
              ? 0
              : (credibleResponse?.total ?? 0)
        );
      }
    } catch (error) {
      if (isActive()) toast.error("Failed to load submissions");
    } finally {
      if (isActive()) setLoading(false);
    }
  };

  const stats = useMemo(() => {
    const total = totalResults;
    const credible = credibleTotal;
    const countries = new Set(
      submissions.map((s) => s.country)
    ).size;
    const primary = submissions.filter(
      (s) => s.category === "primary"
    ).length;

    return { total, credible, countries, primary };
  }, [submissions, totalResults, credibleTotal]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-6 overflow-x-auto whitespace-nowrap">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink
                onClick={() => {
                  setFilterCountry("all");
                  setFilterCategory("all");
                  setFilterReliability("all");
                  setFilterMediaType("all");
                  setSearchQuery("");
                  setPage(1);
                }}
                className="cursor-pointer"
              >
                Home
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbSeparator />

            <BreadcrumbItem>
              <BreadcrumbPage>Directory</BreadcrumbPage>
            </BreadcrumbItem>

            {filterCountry !== "all" && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {getCountryName(filterCountry)}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}

            {filterCategory !== "all" && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="capitalize">
                    {filterCategory}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="mb-8 text-center">
        <h1 className="mb-2">Verified Reference Directory</h1>
        <p className="text-muted-foreground">
          Browse and search community-verified sources for Wikipedia articles
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">
              Total Sources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Credible</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-green-600 dark:text-green-500">{stats.credible}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Countries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-blue-600 dark:text-blue-500">{stats.countries}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">
              Primary Sources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-purple-600 dark:text-purple-500">{stats.primary}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Search & Filter</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by title, publisher, or URL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Select value={filterCountry} onValueChange={setFilterCountry}>
              <SelectTrigger>
                <SelectValue placeholder="All Countries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Countries</SelectItem>
                {COUNTRIES.map((country) => (
                  <SelectItem key={country.code} value={country.code}>
                    <div className="flex items-center gap-2">
                      <FlagIcon countryCode={country.code} countryName={country.name} size="sm" />
                      <span>{country.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="primary">📗 Primary</SelectItem>
                <SelectItem value="secondary">📘 Secondary</SelectItem>
                <SelectItem value="unreliable">🚫 Unreliable</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filterReliability}
              onValueChange={setFilterReliability}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Reliability" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reliability</SelectItem>
                <SelectItem value="credible">✅ Credible</SelectItem>
                <SelectItem value="unreliable">❌ Unreliable</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterMediaType} onValueChange={setFilterMediaType}>
              <SelectTrigger>
                <SelectValue placeholder="All Media Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Media Types</SelectItem>
                <SelectItem value="url">🔗 URL</SelectItem>
                <SelectItem value="pdf">📄 PDF</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date-desc">Newest First</SelectItem>
                <SelectItem value="date-asc">Oldest First</SelectItem>
                <SelectItem value="title-asc">Title A-Z</SelectItem>
                <SelectItem value="title-desc">Title Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* View Toggle */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {submissions.length} of {totalResults} sources
            </div>
            <div className="flex space-x-2">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
              >
                Grid
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("table")}
              >
                Table
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {submissions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-semibold mb-2">No sources found</p>
            <p className="text-muted-foreground">
              Try adjusting your search or filters
            </p>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {submissions.map((submission) => (
            <Card
              key={submission.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <span className="text-3xl">
                    {getCategoryIcon(submission.category)}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className={getReliabilityColor(submission.credibility ?? undefined)}
                      >
                        {credibilityIcon(submission.credibility)}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        {submission.credibility === "credible"
                          ? "Verified as a reliable source according to Wikipedia guidelines."
                          : submission.credibility === "unreliable"
                            ? "Reviewed and marked as unreliable by verifiers."
                            : "Not rated yet: this source hasn't been reviewed."}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <CardTitle className="text-lg line-clamp-2">
                  {submission.title}
                </CardTitle>
                <CardDescription>{submission.publisher}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className={getCategoryColor(submission.category)}
                      >
                        {submission.category}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        {submission.category === "primary" &&
                          "Primary sources are original materials such as official documents."}
                        {submission.category === "secondary" &&
                          "Secondary sources analyze or interpret primary sources."}
                        {submission.category === "unreliable" &&
                          "Does not meet Wikipedia reliability standards."}
                      </p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge variant="outline">
                        <FlagIcon countryCode={getCountryCode(submission.country)} countryName={getCountryName(submission.country)} size="sm" />{" "}
                        {submission.country}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-sm">
                        Source published in {getCountryName(submission.country)}
                      </p>
                    </TooltipContent>
                  </Tooltip>

                  <Badge variant="outline">
                    {submission.fileType === "pdf" ? "📄" : "🔗"}
                  </Badge>
                </div>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(submission.url, "_blank")}
                      aria-label="Open source"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">Open original source</p>
                  </TooltipContent>
                </Tooltip>

                {submission.wikipediaArticle && (
                  <a
                    href={submission.wikipediaArticle}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 text-sm text-gray-600 hover:underline"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span className="truncate">Wikipedia Article</span>
                  </a>
                )}

                <div className="flex items-center space-x-2 text-xs text-muted-foreground pt-2 border-t">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {submission.verifiedAt
                      ? `Verified ${formatVerifiedDate(submission.verifiedAt)}`
                      : "Not verified yet"}
                  </span>
                </div>

                {submitterOf(submission).username && (
                  <div className="text-xs text-muted-foreground">
                    Submitted by <UserLink {...submitterOf(submission)} className="font-medium" />
                  </div>
                )}

                {submission.verifierNotes && (
                  <div className="bg-muted/50 p-2 rounded text-xs text-muted-foreground">
                    <p className="line-clamp-2">{submission.verifierNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Publisher</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Reliability</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="flex items-center space-x-2">
                            <span>{getCategoryIcon(submission.category)}</span>
                            <span className="truncate">{submission.title}</span>
                          </div>
                          {submitterOf(submission).username && (
                            <div className="text-xs text-muted-foreground">
                              by <UserLink {...submitterOf(submission)} />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{submission.publisher}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          <FlagIcon countryCode={getCountryCode(submission.country)} countryName={getCountryName(submission.country)} size="sm" />{" "}
                          {submission.country}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getCategoryColor(submission.category)}
                        >
                          {submission.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={getReliabilityColor(
                            submission.credibility ?? undefined
                          )}
                        >
                          {credibilityIcon(submission.credibility)}{" "}
                          {credibilityLabel(submission.credibility)}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {submission.verifiedAt
                          ? formatVerifiedDate(submission.verifiedAt)
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(submission.url, "_blank")}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex flex-col items-center gap-4">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>

          <Pagination>
            <PaginationContent>
              {/* Previous */}
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={page === 1 ? "pointer-events-none opacity-50" : ""}
                />
              </PaginationItem>

              {/* Page Numbers */}
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNumber = index + 1;

                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  Math.abs(pageNumber - page) <= 1
                ) {
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        isActive={page === pageNumber}
                        onClick={() => setPage(pageNumber)}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                }

                return null;
              })}

              {/* Next */}
              <PaginationItem>
                <PaginationNext
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={
                    page === totalPages ? "pointer-events-none opacity-50" : ""
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
};
