import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  CheckCircle,
  Users as UsersIcon,
  TrendingUp,
  Search,
  Globe,
  Award,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent } from "../components/ui/card";
import { useAuth } from "../lib/auth-context";
import { submissionApi, userApi } from "../lib/api";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0 });
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("verification");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsResponse, leaderboardResponse] = await Promise.all([
        submissionApi.getStats(),
        userApi.getLeaderboard(undefined, 5),
      ]);

      if (statsResponse.success) {
        setStats(statsResponse.stats);
      }

      if (leaderboardResponse.success) {
        setLeaderboard(leaderboardResponse.users);
      }
    } catch (error) {
      // Silent fail
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/directory?search=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="bg-background border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
          <div className="text-center max-w-4xl mx-auto">
            {/* Breadcrumb */}
            <p className="text-sm text-muted-foreground mb-6">
              SourceWiki › Community Verified Sources
            </p>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              Community-Driven Reference{" "}
              <br className="hidden sm:block" />
              Verification For <span className="text-blue-600">Wikipedia</span>
            </h1>

            {/* Subheading */}
            <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              Help maintain the quality and reliability of Wikipedia sources through
              collaborative verification by editors worldwide
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-6">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search by title, publisher or URL"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 h-12"
                  />
                </div>
                <Button type="submit" size="lg" className="bg-blue-600 hover:bg-blue-700 px-8">
                  Directory
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/directory")}
                  className="hidden sm:flex"
                >
                  Browse Countries
                </Button>
              </div>
            </form>

            {/* Mobile Browse Countries Button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate("/directory")}
              className="sm:hidden text-muted-foreground"
            >
              Browse Countries
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-muted/20 border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Verified Sources */}
            <Card className="text-center border-0 shadow-sm">
              <CardContent className="pt-8 pb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="text-4xl font-bold mb-2">
                  {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
                </div>
                <div className="text-sm text-muted-foreground font-medium">
                  Verified Sources
                </div>
              </CardContent>
            </Card>

            {/* Active Contributors */}
            <Card className="text-center border-0 shadow-sm">
              <CardContent className="pt-8 pb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                    <UsersIcon className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="text-4xl font-bold mb-2">
                  {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
                </div>
                <div className="text-sm text-muted-foreground font-medium">
                  Active Contributors
                </div>
              </CardContent>
            </Card>

            {/* Total Submissions */}
            <Card className="text-center border-0 shadow-sm">
              <CardContent className="pt-8 pb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="text-4xl font-bold mb-2">
                  {loading ? "2" : stats.total > 0 ? stats.total : "2"}
                </div>
                <div className="text-sm text-muted-foreground font-medium">
                  Total Submissions
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-background py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm text-muted-foreground mb-3">★ How It Works</p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
              How SourceWiki Works
            </h2>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              A simple process to build a trusted knowledge directory
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {/* Step 1 */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <FileText className="h-7 w-7 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Submit References</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Upload URLs or PDFs of sources you've used in Wikipedia articles. Categorize
                them as primary, secondary, or potentially unreliable.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <CheckCircle className="h-7 w-7 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Community Verification</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Country based verifiers review submissions for credibility, editorial standards,
                and reliability using established Wikipedia guidelines.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-14 h-14 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <Award className="h-7 w-7 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Build Reputation</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Earn points and badges for contributions. Become a country expert and help
                maintain the world's largest encyclopedia.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Key Features Section */}
      <div className="bg-muted/20 py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm text-muted-foreground mb-3">★ Key Features</p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
              Verified Sources, Trusted Knowledge
            </h2>
            <p className="text-muted-foreground text-base md:text-lg max-w-3xl mx-auto">
              Classify sources, verify with local experts, and reward contributors who keep
              information accurate
            </p>
          </div>

          {/* Tab Buttons */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            <Button
              variant={activeTab === "verification" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("verification")}
              className={
                activeTab === "verification"
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : ""
              }
            >
              <FileText className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Source Verification
            </Button>
            <Button
              variant={activeTab === "review" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("review")}
              className={
                activeTab === "review" ? "bg-blue-600 hover:bg-blue-700 text-white" : ""
              }
            >
              <Globe className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Country Review
            </Button>
            <Button
              variant={activeTab === "reward" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab("reward")}
              className={
                activeTab === "reward" ? "bg-blue-600 hover:bg-blue-700 text-white" : ""
              }
            >
              <Award className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Community Reward
            </Button>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Feature 1 */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                      <FileText className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2">Source Categorization</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Classify sources as primary (original research), secondary
                      (analysis/commentary), or unreliable based on Wikipedia standards.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                      <Globe className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2">Country Based Review</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Verifiers review sources from their region, ensuring cultural context and
                      local expertise in source evaluation.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                      <Search className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2">Searchable Directories</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Browse and search verified sources by country, category, publisher, or
                      reliability status for easy reference.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Feature 4 */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                      <Award className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2">Gamification System</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Earn points and unlock badges as you contribute. Track your progress and
                      compete on country leaderboards.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* About SourceWiki Section */}
      <div className="bg-background py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm text-muted-foreground mb-3">★ About Us</p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
              About SourceWiki
            </h2>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              A community built directory of verified sources for Wikipedia
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-12">
            {/* Stat 1 */}
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-4xl font-bold mb-2">250k</div>
              <div className="text-sm text-muted-foreground">Verified Sources</div>
            </div>

            {/* Stat 2 */}
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <Globe className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-4xl font-bold mb-2">100+</div>
              <div className="text-sm text-muted-foreground">Countries</div>
            </div>

            {/* Stat 3 */}
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                  <UsersIcon className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-4xl font-bold mb-2">10k+</div>
              <div className="text-sm text-muted-foreground">Contributors</div>
            </div>
          </div>
        </div>
      </div>

      {/* Leading Contributors Section */}
      <div className="bg-muted/20 py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">★ Top Contributors</p>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3">
                  Leading Contributors
                </h2>
                <p className="text-sm text-muted-foreground max-w-2xl">
                  Our top verifiers check sources, confirm facts, and earn points for keeping
                  SourceWiki accurate and trusted
                </p>
              </div>
            </div>
          </div>

          <Card className="border shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {leaderboard.length > 0 ? (
                  leaderboard.map((entry, index) => (
                    <div
                      key={entry.id || entry.username}
                      className="flex items-center justify-between px-6 py-5 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-6 flex-1 min-w-0">
                        <span className="text-sm text-muted-foreground font-mono w-6">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="font-medium truncate">{entry.username}</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="text-sm text-muted-foreground hidden sm:inline">
                          {entry.country}
                        </span>
                        <span className="text-sm font-semibold w-12 text-right">
                          {entry.points}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-6 py-12 text-center text-muted-foreground">
                    No contributors yet
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-blue-600 text-white py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6 text-left">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
                  <BookOpen className="h-8 w-8 text-white" strokeWidth={1.5} />
                </div>
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-2">
                  Ready To Get Started?
                </h2>
                <p className="text-blue-100 text-sm md:text-base max-w-xl">
                  Join our community of Wikipedia editors dedicated to maintaining high quality,
                  verifiable references.
                </p>
              </div>
            </div>
            {!user && (
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="bg-white text-blue-600 hover:bg-blue-50 px-8 flex-shrink-0 font-semibold"
              >
                Create Free Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
