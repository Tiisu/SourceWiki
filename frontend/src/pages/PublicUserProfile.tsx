import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Calendar, ExternalLink, Loader2, Star, Trophy } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { FlagIcon } from '../components/FlagIcon';
import { submissionApi, userApi } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { getCategoryIcon, getCountryName } from '../lib/mock-data';

const SOURCES_PER_PAGE = 10;

// Only the public fields GET /api/users/:id returns: no email or account details
interface PublicUser {
  id: string;
  username: string;
  country?: string | null;
  role: 'contributor' | 'verifier' | 'admin';
  points: number;
  badges: Array<{ name: string; icon?: string; earnedAt?: string }>;
  joinDate?: string;
}

interface Stats {
  total: number;
  approved: number;
}

interface ApprovedSource {
  id: string;
  title: string;
  publisher?: string;
  url: string;
  category?: string;
  country?: string;
  verifiedAt?: string;
  createdAt?: string;
}

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

export const PublicUserProfile = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [stats, setStats] = useState<Stats>({ total: 0, approved: 0 });
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [sources, setSources] = useState<ApprovedSource[]>([]);
  const [sourcesPage, setSourcesPage] = useState(1);
  const [sourcesPages, setSourcesPages] = useState(1);
  const [sourcesTotal, setSourcesTotal] = useState(0);
  const [sourcesLoading, setSourcesLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setSources([]);
    setSourcesPage(1);

    userApi
      .getProfile(id)
      .then((data) => {
        if (!active) return;
        setProfile(data.user);
        setStats({ total: data.stats?.total ?? 0, approved: data.stats?.approved ?? 0 });
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    setSourcesLoading(true);

    submissionApi
      .getAll({ submitter: profile.id, status: 'approved', page: sourcesPage, limit: SOURCES_PER_PAGE })
      .then((data) => {
        if (!active) return;
        const page: ApprovedSource[] = data.submissions ?? [];
        // "Show more" appends the next page
        setSources((current) => (sourcesPage === 1 ? page : [...current, ...page]));
        setSourcesTotal(data.total ?? page.length);
        setSourcesPages(Math.max(data.pages ?? 1, 1));
      })
      .catch(() => {
        if (active && sourcesPage === 1) setSources([]);
      })
      .finally(() => {
        if (active) setSourcesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile, sourcesPage]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold mb-2">User not found</h1>
        <p className="text-muted-foreground mb-6">
          This profile doesn't exist or is no longer available.
        </p>
        <Link to="/directory">
          <Button variant="outline">Browse the directory</Button>
        </Link>
      </div>
    );
  }

  const isOwnProfile = currentUser && String(currentUser.id) === String(profile.id);
  const badges = Array.isArray(profile.badges) ? profile.badges : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* HEADER */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold">{profile.username}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <Badge variant="secondary" className="capitalize">{profile.role}</Badge>
                {profile.country && (
                  <Link to={`/country/${profile.country}`} className="inline-flex items-center gap-2 hover:underline">
                    <FlagIcon countryCode={profile.country} countryName={getCountryName(profile.country)} size="sm" />
                    {getCountryName(profile.country)}
                  </Link>
                )}
                {profile.joinDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-4 w-4" /> Joined {formatDate(profile.joinDate)}
                  </span>
                )}
              </div>
            </div>
            {isOwnProfile && (
              <Link to="/profile">
                <Button variant="outline">Go to your dashboard</Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<Trophy className="h-5 w-5" />} label="Points" value={profile.points ?? 0} />
        <StatCard icon={<Star className="h-5 w-5" />} label="Approved sources" value={stats.approved} />
        <StatCard icon={<Award className="h-5 w-5" />} label="Badges" value={badges.length} />
      </div>

      {/* BADGES */}
      <Card>
        <CardHeader>
          <CardTitle>Badges</CardTitle>
        </CardHeader>
        <CardContent>
          {badges.length ? (
            <div className="flex flex-wrap gap-3">
              {badges.map((badge) => (
                <div
                  key={badge.name}
                  className="flex items-center gap-2 rounded-md border px-3 py-2"
                  title={badge.earnedAt ? `Earned ${formatDate(badge.earnedAt)}` : undefined}
                >
                  <span className="text-2xl" aria-hidden="true">{badge.icon || '🏅'}</span>
                  <span className="text-sm font-medium">{badge.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No badges yet.</p>
          )}
        </CardContent>
      </Card>

      {/* APPROVED SOURCES */}
      <Card>
        <CardHeader>
          <CardTitle>Approved sources</CardTitle>
          <CardDescription>
            Sources by {profile.username} that verifiers have approved
            {sourcesTotal > 0 && ` (${sourcesTotal})`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sourcesLoading && sources.length === 0 ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : sources.length === 0 ? (
            <p className="text-sm text-muted-foreground">No approved sources yet.</p>
          ) : (
            <div className="space-y-3">
              <ul className="divide-y">
                {sources.map((source) => (
                  <li key={source.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="font-medium">
                        <span className="mr-2" aria-hidden="true">{getCategoryIcon(source.category ?? '')}</span>
                        {source.title}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {[source.publisher, source.country && getCountryName(source.country), formatDate(source.verifiedAt ?? source.createdAt)]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-sm hover:underline"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
              {sourcesPage < sourcesPages && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={sourcesLoading}
                  onClick={() => setSourcesPage(sourcesPage + 1)}
                >
                  {sourcesLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Show more
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const StatCard = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) => (
  <Card>
    <CardContent className="pt-6 flex items-center gap-3">
      <div className="text-muted-foreground">{icon}</div>
      <div>
        <div className="text-2xl font-semibold">{value}</div>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </CardContent>
  </Card>
);
