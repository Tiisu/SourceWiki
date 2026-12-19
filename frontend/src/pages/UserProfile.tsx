import { useMemo, useState, useEffect, type FormEvent } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs';
import {
  Award,
  TrendingUp,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  Mail,
  MapPin,
  Trophy,
  Star,
  Target,
  Activity,
  Loader2,
  Globe,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { SubmissionModal } from '../components/SubmissionModal';
import type { EditableSubmission } from '../components/SubmissionFormContent';
import { useAuth } from '../lib/auth-context';
import { authApi, submissionApi, userApi } from '../lib/api';
import { toast } from 'sonner';
import { FlagIcon } from '../components/FlagIcon';
import { getCountryName, getCountryCode } from '../lib/mock-data';

/* ------------------ TYPES ------------------ */

interface BadgeRule {
  id: string;
  name: string;
  icon: string;
  description: string;
}

interface EarnedBadge {
  id?: string;
  name: string;
  icon: string;
  earnedAt?: string;
}

interface Submission {
  id: string;
  count: number;
  submissions: {id: string; url: String; title: String; publisher: String; country: String; Category: String; status: String; credibility: String;
  category?: string;
  wikipediaArticle?: string | null;
  fileType:String;
  fileName: String;
  submittedDate: Date;}[];
  title?: string;
  points?: number;
  submittedDate?: string;
  _id?: string;
  createdAt?: string;
  status?: 'verified' | 'pending' | 'rejected';
  total?: number;
  page?: number;
  pages?: number;
}

type SubmissionItem = Submission['submissions'][number];

/** The values the edit form starts with */
const toEditable = (sub: SubmissionItem): EditableSubmission => ({
  id: sub.id,
  url: String(sub.url ?? ''),
  title: String(sub.title ?? ''),
  publisher: String(sub.publisher ?? ''),
  country: String(sub.country ?? ''),
  category: (sub.category ?? 'secondary') as EditableSubmission['category'],
  wikipediaArticle: sub.wikipediaArticle ?? '',
  fileType: String(sub.fileType ?? 'url') === 'pdf' ? 'pdf' : 'url',
  fileName: sub.fileName ? String(sub.fileName) : null,
});

/* ------------------ COMPONENT ------------------ */

export const UserProfile = () => {
  const { user,token } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  /* ---------- SAFE USER ---------- */
  const safeUser = {
    username: user?.username ?? 'User',
    email: user?.email ?? '',
    wikimediaUsername: user?.wikimediaUsername ?? '',
    hasPassword: user?.hasPassword ?? false,
    role: user?.role ?? 'user',
    country: user?.country ?? '',
    joinDate: user?.joinDate ?? new Date().toISOString(),
    points: user?.points ?? 0,
    badges: user?.badges ?? [],
  };

  const [activeTab, setActiveTab] = useState('dashboard');
  const [submissions, setSubmissions] = useState<Submission>({id: '', count: 0, submissions: []});
  const [badgeRules, setBadgeRules] = useState<BadgeRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [badgesLoading, setBadgesLoading] = useState(true);
  const [editing, setEditing] = useState<EditableSubmission | null>(null);
  const [deleting, setDeleting] = useState<SubmissionItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const points = 10;

  /* ------------------ EDIT / DELETE PENDING SUBMISSIONS ------------------ */

  const handleSaved = (saved: EditableSubmission) => {
    setSubmissions(prev => ({
      ...prev,
      submissions: prev.submissions.map(s => (s.id === saved.id ? { ...s, ...saved } : s)),
    }));
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await submissionApi.delete(deleting.id);
      setSubmissions(prev => ({
        ...prev,
        count: Math.max(0, prev.count - 1),
        submissions: prev.submissions.filter(s => s.id !== deleting.id),
      }));
      toast.success('Submission deleted');
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the submission');
    } finally {
      setDeleteBusy(false);
    }
  };

  /* ------------------ FETCH BADGE RULES ------------------ */

  useEffect(() => {
    const fetchBadgeRules = async () => {
      try {
        setBadgesLoading(true);
        const response = await userApi.getBadgeRules();
        setBadgeRules(response.badges || []);
      } catch (error) {
        console.error('Failed to load badge rules:', error);
        toast.error('Failed to load badge information');
      } finally {
        setBadgesLoading(false);
      }
    };

    fetchBadgeRules();
  }, []);

  /* ------------------ FETCH SUBMISSIONS ------------------ */

useEffect(() => {
  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const data = await Promise.resolve(submissionApi.getMy());
      setSubmissions(data);
      console.log(submissions);
      
    } catch (error) {
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  fetchSubmissions();
  
}, [user]);


  /* ------------------ STATS ------------------ */

  const stats = useMemo(() => {
    const total = submissions.count;
    const verified = submissions.submissions.filter(s => s.status === 'approved').length;
    const pending = submissions.submissions.filter(s => s.status === 'pending').length;
    const rejected = submissions.submissions.filter(s => s.status === 'rejected').length;

    return {
      total,
      verified,
      pending,
      rejected,
      pointsEarned: submissions.count
    };
  }, [submissions]);



  /* ------------------ BADGE LOGIC ------------------ */

  // Create a map of earned badges by ID and name for quick lookup
  const earnedBadgeMap = useMemo(() => {
    const map = new Map<string, EarnedBadge>();
    safeUser.badges.forEach((badge: EarnedBadge) => {
      if (badge.id) map.set(badge.id, badge);
      map.set(badge.name, badge);
    });
    return map;
  }, [safeUser.badges]);

  // Combine badge rules with earned status
  const badgesWithStatus = useMemo(() => {
    return badgeRules.map(rule => {
      const earned = earnedBadgeMap.get(rule.id) || earnedBadgeMap.get(rule.name);
      return {
        ...rule,
        earned: !!earned,
        earnedAt: earned?.earnedAt,
      };
    });
  }, [badgeRules, earnedBadgeMap]);

  const earnedBadgesCount = useMemo(() => {
    return badgesWithStatus.filter(b => b.earned).length;
  }, [badgesWithStatus]);

  // Find the next badge to earn
  const nextBadge = useMemo(() => {
    return badgesWithStatus.find(b => !b.earned);
  }, [badgesWithStatus]);

  /* ------------------ LOADING ------------------ */

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  /* ------------------ RENDER ------------------ */

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="max-w-7xl mx-auto p-6">

        {/* HEADER */}
        <h1 className="text-4xl font-bold mb-2">User Dashboard</h1>
        <p className="text-muted-foreground mb-8">
          Track your submissions, points, and achievements
        </p>

        {/* USER SUMMARY */}
        <Card className="mb-8 bg-gradient-to-r from-blue-600 to-purple-600 ">
          <CardContent className="pt-6 flex flex-col md:flex-row justify-between">
            <div>
              <h2 className="text-3xl font-bold">{safeUser.username}</h2>
              <p className="capitalize text-blue-100">{safeUser.role}</p>

              <div className="flex gap-4 mt-4 text-sm flex-wrap">
                               {safeUser.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-4 w-4" /> {safeUser.email}
                  </span>
                )}
                {safeUser.wikimediaUsername && (
                  <span className="flex items-center gap-1">
                    <Globe className="h-4 w-4" /> Wikimedia: {safeUser.wikimediaUsername}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {safeUser.country && (
                    <FlagIcon 
                      countryCode={getCountryCode(safeUser.country)} 
                      countryName={getCountryName(safeUser.country)} 
                      size="sm" 
                    />
                  )}
                  {' '}
                  {safeUser.country || 'Unknown'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined{' '}
                  {new Date(safeUser.joinDate).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="text-center mt-6 md:mt-0">
              <Trophy className="h-8 w-8 mx-auto mb-2" />
              <div className="text-3xl font-bold">
                {safeUser.points}
              </div>
              <div className="text-blue-100 text-sm">
                Total Points
              </div>
            </div>
          </CardContent>
        </Card>

        {/* COMPREHENSIVE STATS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-green-50 to-green-100">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-600" />
              <div className="text-3xl font-bold text-green-700">{stats.verified}</div>
              <p className="text-sm text-green-600">Verified</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100">
            <CardContent className="pt-6 text-center">
              <Clock className="h-8 w-8 mx-auto mb-2 text-yellow-600" />
              <div className="text-3xl font-bold text-yellow-700">{stats.pending}</div>
              <p className="text-sm text-yellow-600">Pending</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-red-50 to-red-100">
            <CardContent className="pt-6 text-center">
              <XCircle className="h-8 w-8 mx-auto mb-2 text-red-600" />
              <div className="text-3xl font-bold text-red-700">{stats.rejected}</div>
              <p className="text-sm text-red-600">Rejected</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
            <CardContent className="pt-6 text-center">
              <Star className="h-8 w-8 mx-auto mb-2 text-purple-600" />
              <div className="text-3xl font-bold text-purple-700">{earnedBadgesCount}</div>
              <p className="text-sm text-purple-600">Badges Earned</p>
            </CardContent>
          </Card>
        </div>

        {/* ADDITIONAL STATS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Submissions</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Activity className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Points from Submissions</p>
                  <p className="text-2xl font-bold">{stats.pointsEarned}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Success Rate</p>
                  <p className="text-2xl font-bold">
                    {stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) : 0}%
                  </p>
                </div>
                <Target className="h-8 w-8 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TABS */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
         <TabsList>
  <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
  <TabsTrigger value="badges">Badges</TabsTrigger>
  <TabsTrigger value="submissions">Submissions</TabsTrigger>
  <TabsTrigger value="settings">Account Settings</TabsTrigger>
</TabsList>

          {/* DASHBOARD */}
          <TabsContent value="dashboard" className="mt-6">
            <div className="grid gap-6">
              {/* Points Progress */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-600" />
                    Points & Level Progress
                  </CardTitle>
                  <CardDescription>
                    Track your journey to becoming a top contributor
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">Current Points</span>
                      <span className="text-sm font-bold text-blue-600">{safeUser.points} pts</span>
                    </div>
                    <Progress value={(safeUser.points / 1000) * 100} className="h-3" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {1000 - safeUser.points} points until Top Contributor
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                      <p className="text-sm text-blue-600 font-medium">From Submissions</p>
                      <p className="text-2xl font-bold text-blue-700">{stats.pointsEarned}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-purple-600 font-medium">Badges Unlocked</p>
                      <p className="text-2xl font-bold text-purple-700">{earnedBadgesCount}/{badgeRules.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Next Badge */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-indigo-600" />
                    Next Badge
                  </CardTitle>
                  <CardDescription>
                    Keep contributing to unlock your next achievement
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {badgesLoading ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    </div>
                  ) : nextBadge ? (
                    <div>
                      <div className="flex items-center gap-4 mb-4">
                        <div className="text-5xl">
                          {nextBadge.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-lg">
                            {nextBadge.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {nextBadge.description}
                          </p>
                        </div>
                      </div>
                      <div className="bg-muted p-3 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Complete the requirements to unlock this badge
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Trophy className="h-16 w-16 mx-auto mb-4 text-yellow-600" />
                      <p className="font-bold text-lg mb-2">All Badges Earned! 🎉</p>
                      <p className="text-muted-foreground">You've unlocked every achievement. Amazing work!</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-green-600" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {submissions.submissions.length > 0 ? (
                    <div className="space-y-3">
                      {submissions.submissions.slice(0, 3).map(sub => (
                        <div key={sub.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                          {sub.status === 'verified' && <CheckCircle className="h-5 w-5 text-green-600" />}
                          {sub.status === 'pending' && <Clock className="h-5 w-5 text-yellow-600" />}
                          {sub.status === 'rejected' && <XCircle className="h-5 w-5 text-red-600" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{sub.title}</p>
                            {/* <p className="text-xs text-gray-500">
                              {new Date(sub.submittedDate).toLocaleDateString()}
                            </p> */}
                          </div>
                          
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No activity yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* BADGES */}
          <TabsContent value="badges" className="mt-6">
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Badge Progress</p>
                    <p className="text-2xl font-bold">
                      {earnedBadgesCount} / {badgeRules.length}
                    </p>
                  </div>
                  <Award className="h-12 w-12 text-yellow-600" />
                </div>
                <Progress 
                  value={badgeRules.length > 0 ? (earnedBadgesCount / badgeRules.length) * 100 : 0} 
                  className="mt-4 h-3"
                />
              </CardContent>
            </Card>

            {badgesLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : badgeRules.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground text-lg">No badges available</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {badgesWithStatus.map(badge => {
                  return (
                    <Card
                      key={badge.id}
                      className={`transition-all ${
                        badge.earned 
                          ? 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-300 shadow-md' 
                          : 'opacity-60 hover:opacity-80'
                      }`}
                    >
                      <CardContent className="text-center pt-6">
                        <div className="relative">
                          <div className={`text-6xl mb-3 ${!badge.earned ? 'grayscale' : ''}`}>
                            {badge.icon}
                          </div>
                          {!badge.earned && (
                            <div className="absolute top-0 right-0 bg-gray-200 rounded-full p-2">
                              <Lock className="h-4 w-4 text-gray-600" />
                            </div>
                          )}
                        </div>
                        <p className="font-bold text-lg mb-1">{badge.name}</p>
                        <p className="text-sm text-muted-foreground mb-3">
                          {badge.description}
                        </p>
                        
                        {badge.earned ? (
                          <div>
                            <Badge className="bg-green-600 hover:bg-green-700 mb-2">
                              ✓ Earned
                            </Badge>
                            {badge.earnedAt && (
                              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(badge.earnedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <Badge variant="outline" className="border-gray-400">
                              <Lock className="h-3 w-3 mr-1" />
                              Locked
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-2">
                              Complete the requirements to unlock
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* SUBMISSIONS */}
          <TabsContent value="submissions" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : submissions.submissions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Activity className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground text-lg">No submissions yet</p>
                  <p className="text-muted-foreground/70 text-sm mt-2">Start contributing to earn points and badges!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {submissions.submissions.map(sub => (
                  <Card key={sub.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-start gap-3">
                            {sub.status === 'verified' && (
                              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            )}
                            {sub.status === 'pending' && (
                              <Clock className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                            )}
                            {sub.status === 'rejected' && (
                              <XCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                            )}
                            <div>
                              <p className="font-semibold">{sub.title}</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                <Calendar className="h-3 w-3 inline mr-1" />
                                {new Date(sub.submittedDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          
                            <div className="flex items-center gap-1 bg-blue-50 px-3 py-1 rounded-full">
                              <Award className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-semibold text-blue-700">
                                +{points} pts
                              </span>
                            </div>
                        
                          
                          {/* Only pending submissions can still be changed */}
                          {sub.status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(toEditable(sub))}
                                aria-label={`Edit ${sub.title}`}
                              >
                                <Pencil className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                onClick={() => setDeleting(sub)}
                                aria-label={`Delete ${sub.title}`}
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </Button>
                            </div>
                          )}

                          <Badge
                            variant={
                              sub.status === 'verified'
                                ? 'default'
                                : sub.status === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                            className="capitalize"
                          >
                            {sub.status}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ACCOUNT SETTINGS */}
          <TabsContent value="settings" className="mt-6">
            <Card className="max-w-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Change Password
                </CardTitle>
                <CardDescription>
                  Update the password you use to sign in to your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {safeUser.hasPassword ? (
                  <form onSubmit={handleChangePassword} className="space-y-5">
                    <div className="space-y-2">
                      <label htmlFor="currentPassword" className="text-sm font-medium">
                        Current Password
                      </label>
                      <input
                        id="currentPassword"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                        required
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                        placeholder="Enter your current password"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="newPassword" className="text-sm font-medium">
                        New Password
                      </label>
                      <input
                        id="newPassword"
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        required
                        minLength={6}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                        placeholder="Enter your new password"
                      />
                      <p className="text-xs text-muted-foreground">Use at least 6 characters.</p>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="confirmPassword" className="text-sm font-medium">
                        Confirm New Password
                      </label>
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                        minLength={6}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                        placeholder="Enter your new password again"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={passwordLoading}
                      className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {passwordLoading ? 'Changing Password...' : 'Change Password'}
                    </button>
                  </form>
                ) : (
                  <div className="rounded-md border border-dashed p-4">
                    <p className="font-medium">Password changes are unavailable</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      This account signs in through Wikimedia and does not have a local password to change.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <SubmissionModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        submission={editing ?? undefined}
        onSaved={handleSaved}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && !deleteBusy && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this submission?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.title}" will be removed before a verifier reviews it. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteBusy}
              onClick={(e) => {
                // Keep the dialog open until the delete has finished
                e.preventDefault();
                handleDelete();
              }}
            >
              {deleteBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

/* ------------------ STAT CARD ------------------ */

const Stat = ({ title, value }: { title: string; value: number }) => (
  <Card>
    <CardContent className="pt-6 text-center">
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-sm text-muted-foreground">{title}</p>
    </CardContent>
  </Card>
);