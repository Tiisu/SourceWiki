import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle,
  Users,
  TrendingUp,
  ArrowRight,
  FileText,
  Globe,
  Search,
  Award,
} from "lucide-react";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { useAuth } from "../lib/auth-context";
import { submissionApi, userApi } from "../lib/api";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";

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
      // Silently fail
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            {/* Icon */}
            <div className="flex justify-center mb-8">
              <div className="p-6 bg-blue-600 rounded-2xl">
                <BookOpen className="h-16 w-16 text-white" />
              </div>
            </div>

            {/* Breadcrumb */}
            <p className="text-sm text-muted-foreground mb-4">
              SourceWiki › Community Verified Sources
            </p>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 max-w-4xl mx-auto leading-tight">
              Community-Driven Reference Verification For{" "}
              <span className="text-blue-600">Wikipedia</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
              Help maintain the quality and reliability of Wikipedia sources through
              collaborative verification by editors worldwide
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
              {user ? (
                <>
                  <Button
                    size="lg"
                    onClick={() => navigate("/submit")}
                    className="bg-black hover:bg-black/90 text-white px-8"
                  >
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => navigate("/directory")}
                    className="px-8"
                  >
                    Explore Sources
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="lg"
                    onClick={() => navigate("/auth")}
                    className="bg-black hover:bg-black/90 text-white px-8"
                  >
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => navigate("/directory")}
                    className="px-8"
                  >
                    Explore Sources
                  </Button>
                </>
              )}
            </div>

            {/* Browse Countries Link */}
            <button
              onClick={() => navigate("/directory")}
              className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
              <Globe className="h-3 w-3" />
              Browse Countries
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
            <Card className="border-0 bg-muted/30">
              <CardContent className="pt-6 text-center">
                <div className="flex justify-center mb-3">
                  <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                    <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-500" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1">
                  {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
                </div>
                <div className="text-sm text-muted-foreground">Verified Sources</div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-muted/30">
              <CardContent className="pt-6 text-center">
                <div className="flex justify-center mb-3">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                    <Users className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1">
                  {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
                </div>
                <div className="text-sm text-muted-foreground">Active Contributors</div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-muted/30">
              <CardContent className="pt-6 text-center">
                <div className="flex justify-center mb-3">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                    <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-500" />
                  </div>
                </div>
                <div className="text-3xl font-bold mb-1">
                  {loading ? "2" : stats.approved > 0 ? stats.approved : "2"}
                </div>
                <div className="text-sm text-muted-foreground">Total Submissions</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-muted/20 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-4">
            <p className="text-sm text-muted-foreground mb-2">★ How It Works</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How SourceWiki Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A simple process to build a trusted knowledge directory
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <FileText className="h-8 w-8 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Submit References</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Upload URLs or PDFs of sources you've used in Wikipedia articles. Categorize
                them as primary, secondary, or potentially unreliable.
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <CheckCircle className="h-8 w-8 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Community Verification</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Country-based verifiers review submissions for credibility, editorial
                standards, and reliability using established Wikipedia guidelines.
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Award className="h-8 w-8 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3">Build Reputation</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Earn points and badges for contributions. Become a country expert and help
                maintain the world's largest encyclopedia.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Key Features */}
      <div className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-4">
            <p className="text-sm text-muted-foreground mb-2">★ Key Features</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Verified Sources, Trusted Knowledge
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-12">
              Classify sources, verify with local experts, and reward contributors who keep
              information accurate
            </p>
          </div>

          <Tabs defaultValue="verification" className="w-full">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-3 mb-12">
              <TabsTrigger value="verification">Source Verification</TabsTrigger>
              <TabsTrigger value="review">Country Review</TabsTrigger>
              <TabsTrigger value="reward">Community Reward</TabsTrigger>
            </TabsList>

            <TabsContent value="verification" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <FileText className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Source Categorization</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Classify sources as primary (original research), secondary
                      (analysis/commentary), or unreliable based on Wikipedia standards.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <Search className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Searchable Directories</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Browse and search verified sources by country, category, publisher, or
                      reliability status for easy reference.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="review" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <Globe className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Country Based Review</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Verifiers review sources from their region, ensuring cultural context and
                      local expertise in source evaluation.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <CheckCircle className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Quality Standards</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      All sources are reviewed against Wikipedia's verifiability and reliable
                      sources guidelines.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="reward" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <Award className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Gamification System</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Earn points and unlock badges as you contribute. Track your progress and
                      compete on country leaderboards.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
                        <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                      </div>
                      <CardTitle className="text-lg">Track Progress</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Monitor your contributions, see your ranking, and become a recognized expert
                      in your country.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* About Section */}
      <div className="bg-muted/20 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm text-muted-foreground mb-2">★ About Us</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">About SourceWiki</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A community-built directory of verified sources for Wikipedia
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <FileText className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-2">250k</div>
              <div className="text-sm text-muted-foreground">Verified Sources</div>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Globe className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-2">100+</div>
              <div className="text-sm text-muted-foreground">Countries</div>
            </div>

            <div className="text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-2">10k+</div>
              <div className="text-sm text-muted-foreground">Contributors</div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Contributors */}
      <div className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-sm text-muted-foreground mb-2">★ Top Contributors</p>
              <h2 className="text-3xl md:text-4xl font-bold">Leading Contributors</h2>
              <p className="text-muted-foreground mt-2">
                Our top verifiers check sources, confirm facts, and earn points for keeping SourceWiki accurate and trusted
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate("/directory")}>
              View All
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/30 border-b">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground uppercase">
                        Rank
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground uppercase">
                        User
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground uppercase">
                        Country
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground uppercase">
                        Points
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground uppercase">
                        Verified
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {leaderboard.length > 0 ? (
                      leaderboard.map((entry, index) => (
                        <tr key={entry.id || entry.username} className="hover:bg-muted/50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {index === 0 && <span className="text-lg">🥇</span>}
                              {index === 1 && <span className="text-lg">🥈</span>}
                              {index === 2 && <span className="text-lg">🥉</span>}
                              <span className="text-sm">{String(index + 1).padStart(2, "0")}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-medium">
                            {entry.username}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                            {entry.country}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">{entry.points}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-4 w-4 text-blue-600" />
                              <span>{entry.badges?.length || 0}</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                          No contributors yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-blue-50 dark:bg-blue-950/20 py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-white dark:bg-blue-900/20 rounded-2xl">
              <BookOpen className="h-12 w-12 text-blue-600" />
            </div>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready To Get Started?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join our community of Wikipedia editors dedicated to maintaining high-quality,
            verifiable references.
          </p>
          {!user && (
            <Button
              size="lg"
              onClick={() => navigate("/auth")}
              className="bg-black hover:bg-black/90 text-white px-8"
            >
              Create Free Account
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
