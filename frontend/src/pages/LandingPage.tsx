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
  const [contributorCount, setContributorCount] = useState(0);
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
        setContributorCount(leaderboardResponse.total || 0);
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

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2 font-semibold text-lg">
                <BookOpen className="h-5 w-5" />
                <span>SourceWiki</span>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <button
                  onClick={() => scrollToSection("features")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Features
                </button>
                <button
                  onClick={() => scrollToSection("about")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  About Us
                </button>
                <button
                  onClick={() => scrollToSection("contributors")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Contributors
                </button>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate("/directory")}>
                Directory
              </Button>
              <Button variant="ghost" size="sm">
                All Countries
              </Button>
              {!user ? (
                <Button size="sm" onClick={() => navigate("/auth")} className="bg-blue-600 hover:bg-blue-700">
                  Login
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => navigate("/profile")}>
                  Profile
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="text-center max-w-4xl mx-auto">
            {/* Breadcrumb */}
            <p className="text-xs text-muted-foreground mb-8">
              SourceWiki › Community Verified Sources
            </p>

            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight tracking-tight">
              Community-Driven Reference
              <br />
              Verification For <span className="text-blue-600">Wikipedia</span>
            </h1>

            {/* Subheading */}
            <p className="text-sm md:text-base text-muted-foreground mb-10 max-w-2xl mx-auto">
              Help maintain the quality and reliability of Wikipedia sources through
              collaborative verification by editors worldwide
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-4">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search by title, publisher or URL"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 h-11 bg-background"
                  />
                </div>
                <Button type="submit" size="default" className="bg-blue-600 hover:bg-blue-700 px-6">
                  Directory
                </Button>
              </div>
            </form>

            {/* Browse Countries Link */}
            <button
              onClick={() => navigate("/directory")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <Globe className="h-3.5 w-3.5" />
              Browse Countries
            </button>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-muted/30 border-y">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Verified Sources */}
            <Card className="bg-background/50 backdrop-blur border-0 shadow-sm">
              <CardContent className="pt-10 pb-10 px-6">
                <div className="text-left">
                  <div className="mb-5">
                    <div className="inline-flex w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 items-center justify-center">
                      <CheckCircle className="h-7 w-7 text-blue-600" strokeWidth={2} />
                    </div>
                  </div>
                  <div className="text-5xl font-bold mb-3">
                    {loading ? "—" : stats.approved || "—"}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">
                    Verified Sources
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Active Contributors */}
            <Card className="bg-background/50 backdrop-blur border-0 shadow-sm">
              <CardContent className="pt-10 pb-10 px-6">
                <div className="text-left">
                  <div className="mb-5">
                    <div className="inline-flex w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 items-center justify-center">
                      <UsersIcon className="h-7 w-7 text-blue-600" strokeWidth={2} />
                    </div>
                  </div>
                  <div className="text-5xl font-bold mb-3">
                    {loading ? "—" : contributorCount || "—"}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">
                    Active Contributors
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Submissions */}
            <Card className="bg-background/50 backdrop-blur border-0 shadow-sm">
              <CardContent className="pt-10 pb-10 px-6">
                <div className="text-left">
                  <div className="mb-5">
                    <div className="inline-flex w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/20 items-center justify-center">
                      <TrendingUp className="h-7 w-7 text-blue-600" strokeWidth={2} />
                    </div>
                  </div>
                  <div className="text-5xl font-bold mb-3">
                    {loading ? "—" : stats.total || "—"}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">
                    Total Submissions
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-muted/30 py-20 md:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">★ How It Works</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-5 tracking-tight">
              How SourceWiki Works
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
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
      <div className="bg-background py-20 md:py-24" id="features">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">★ Key Features</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-5 tracking-tight">
              Verified Sources, Trusted Knowledge
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto">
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
      <div className="bg-muted/30 py-20 md:py-24" id="about">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">★ About Us</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-5 tracking-tight">
              About SourceWiki
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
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
      <div className="bg-background py-20 md:py-24" id="contributors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider">★ Top Contributors</p>
                <h2 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
                  Leading Contributors
                </h2>
                <p className="text-sm text-muted-foreground max-w-xl">
                  Our top verifiers check sources, confirm facts, and earn points for keeping
                  SourceWiki accurate and trusted
                </p>
              </div>
            </div>
          </div>

          <Card className="border-0 shadow-md bg-background/50 backdrop-blur overflow-hidden">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {leaderboard.length > 0 ? (
                  leaderboard.map((entry, index) => (
                    <div
                      key={entry.id || entry.username}
                      className="flex items-center justify-between px-8 py-6 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-8 flex-1 min-w-0">
                        <span className="text-xs text-muted-foreground font-mono w-8">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="font-semibold truncate text-base">{entry.username}</span>
                      </div>
                      <div className="flex items-center gap-8">
                        <span className="text-sm text-muted-foreground hidden sm:inline">
                          {entry.country}
                        </span>
                        <span className="text-sm font-bold w-14 text-right">
                          {entry.points}
                        </span>
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="h-6 w-6 text-blue-600" strokeWidth={2} />
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-8 py-16 text-center text-muted-foreground text-sm">
                    No contributors yet
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-blue-600 text-white py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-10">
            <div className="flex items-center gap-8 text-left">
              <div className="flex-shrink-0">
                <div className="w-20 h-20 rounded-3xl bg-white/10 flex items-center justify-center">
                  <BookOpen className="h-10 w-10 text-white" strokeWidth={1.5} />
                </div>
              </div>
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-3 tracking-tight">
                  Ready To Get Started?
                </h2>
                <p className="text-blue-50 text-sm md:text-base max-w-lg">
                  Join our community of Wikipedia editors dedicated to maintaining high quality,
                  verifiable references.
                </p>
              </div>
            </div>
            {!user && (
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="bg-white text-blue-600 hover:bg-blue-50 px-10 py-6 text-base flex-shrink-0 font-semibold h-auto"
              >
                Create Free Account
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
