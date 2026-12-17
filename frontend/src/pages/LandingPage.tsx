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
import { Card, CardContent } from "../components/ui/card";
import { useAuth } from "../lib/auth-context";
import { submissionApi, userApi } from "../lib/api";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0 });
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center">
        <p className="text-sm text-muted-foreground mb-4">
          SourceWiki › Community Verified Sources
        </p>

        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
          Community-Driven Reference <br className="hidden sm:block" />
          Verification For <span className="text-blue-600">Wikipedia</span>
        </h1>

        <p className="text-base text-muted-foreground mb-8 max-w-2xl mx-auto">
          Help maintain the quality and reliability of Wikipedia sources through collaborative
          verification by editors worldwide
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Button
            size="lg"
            onClick={() => navigate(user ? "/submit" : "/auth")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-11"
          >
            Get Started
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => navigate("/directory")}
            className="px-8 h-11"
          >
            Browse Directory
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <Card className="text-center py-8">
            <CardContent className="pt-6">
              <div className="flex justify-center mb-3">
                <CheckCircle className="h-8 w-8 text-blue-600" strokeWidth={1.5} />
              </div>
              <div className="text-3xl font-bold mb-1">
                {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
              </div>
              <div className="text-sm text-muted-foreground">Verified Sources</div>
            </CardContent>
          </Card>

          <Card className="text-center py-8">
            <CardContent className="pt-6">
              <div className="flex justify-center mb-3">
                <UsersIcon className="h-8 w-8 text-blue-600" strokeWidth={1.5} />
              </div>
              <div className="text-3xl font-bold mb-1">
                {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
              </div>
              <div className="text-sm text-muted-foreground">Active Contributors</div>
            </CardContent>
          </Card>

          <Card className="text-center py-8">
            <CardContent className="pt-6">
              <div className="flex justify-center mb-3">
                <TrendingUp className="h-8 w-8 text-blue-600" strokeWidth={1.5} />
              </div>
              <div className="text-3xl font-bold mb-1">
                {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
              </div>
              <div className="text-sm text-muted-foreground">Total Submissions</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-muted/30 py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm text-muted-foreground mb-2">★ How It Works</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How SourceWiki Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A simple process to build a trusted knowledge directory
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-2">Submit References</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Upload URLs or PDFs of sources you've used in Wikipedia articles. Categorize them as
                primary, secondary, or potentially unreliable.
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-2">Community Verification</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Country-based verifiers review submissions for credibility, editorial standards, and
                reliability using established Wikipedia guidelines.
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <Award className="h-6 w-6 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-2">Build Reputation</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Earn points and badges for contributions. Become a country expert and help maintain
                the world's largest encyclopedia.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Key Features */}
      <div className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm text-muted-foreground mb-2">★ Key Features</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Verified Sources, Trusted Knowledge
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Classify sources, verify with local experts, and reward contributors who keep
              information accurate
            </p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center mb-12">
            <Button
              variant="default"
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <FileText className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Source Verification
            </Button>
            <Button variant="outline" size="sm">
              <Globe className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Country Review
            </Button>
            <Button variant="outline" size="sm">
              <Award className="h-4 w-4 mr-2" strokeWidth={1.5} />
              Community Reward
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Source Categorization</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Classify sources as primary (original research), secondary
                      (analysis/commentary), or unreliable based on Wikipedia standards.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <Globe className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Country-Based Review</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Verifiers review sources from their region, ensuring cultural context and local
                      expertise in source evaluation.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <Search className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Searchable Directories</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Browse and search verified sources by country, category, publisher, or
                      reliability status for easy reference.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <Award className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Gamification System</h3>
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

      {/* About SourceWiki */}
      <div className="bg-muted/30 py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm text-muted-foreground mb-2">★ About Us</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">About SourceWiki</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A community-built directory of verified sources for Wikipedia
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">250k</div>
              <div className="text-sm text-muted-foreground">Verified Sources</div>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <Globe className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">100+</div>
              <div className="text-sm text-muted-foreground">Countries</div>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <UsersIcon className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">10k+</div>
              <div className="text-sm text-muted-foreground">Contributors</div>
            </div>
          </div>
        </div>
      </div>

      {/* Leading Contributors */}
      <div className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-sm text-muted-foreground mb-1">★ Top Contributors</p>
                <h2 className="text-3xl md:text-4xl font-bold">Leading Contributors</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate("/directory")}>
                View All
              </Button>
            </div>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Our top verifiers check sources, confirm facts, and earn points for keeping SourceWiki
              accurate and trusted
            </p>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {leaderboard.length > 0 ? (
                  leaderboard.map((entry, index) => (
                    <div
                      key={entry.id || entry.username}
                      className="flex items-center justify-between px-6 py-4 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <span className="text-sm text-muted-foreground w-6">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="font-medium">{entry.username}</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="text-sm text-muted-foreground">{entry.country}</span>
                        <span className="text-sm font-medium">{entry.points}</span>
                        <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                          <CheckCircle className="h-4 w-4 text-blue-600" strokeWidth={1.5} />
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
                  <BookOpen className="h-8 w-8 text-white" strokeWidth={1.5} />
                </div>
              </div>
              <div className="text-left">
                <h2 className="text-2xl md:text-3xl font-bold mb-2">Ready to Get Started?</h2>
                <p className="text-blue-100 text-sm">
                  Join our community of Wikipedia editors dedicated to maintaining high-quality,
                  verifiable references.
                </p>
              </div>
            </div>
            {!user && (
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="bg-white text-blue-600 hover:bg-blue-50 px-8 flex-shrink-0"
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
