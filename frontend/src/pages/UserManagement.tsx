import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Globe, Loader2, MoreHorizontal, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { FlagIcon } from '../components/FlagIcon';
import { adminApi, countryApi } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { COUNTRIES, getCountryName } from '../lib/mock-data';

type Role = 'contributor' | 'verifier' | 'admin';

const ROLES: Role[] = ['contributor', 'verifier', 'admin'];
const PAGE_SIZE = 20;
const ALL = 'all'; // Radix Select items can't have an empty value

interface ManagedUser {
  id: string;
  username: string;
  email?: string | null;
  wikimediaUsername?: string | null;
  role: Role;
  country?: string | null;
  isActive: boolean;
  createdAt?: string;
}

interface CountryRecord {
  countryCode: string;
  countryName: string;
  verifiers: Array<{ userId: { id: string } | string | null }>;
}

interface PendingAction {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  run: () => Promise<string>; // resolves to the success message
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong';

const verifierId = (entry: CountryRecord['verifiers'][number]) =>
  entry.userId && typeof entry.userId === 'object' ? entry.userId.id : entry.userId;

export const UserManagement = () => {
  const { user: currentUser } = useAuth();

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(ALL);
  const [countryFilter, setCountryFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);

  // Data
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [countries, setCountries] = useState<CountryRecord[]>([]);

  // Dialogs
  const [roleTarget, setRoleTarget] = useState<ManagedUser | null>(null);
  const [newRole, setNewRole] = useState<Role>('contributor');
  const [countryTarget, setCountryTarget] = useState<ManagedUser | null>(null);
  const [countryToAssign, setCountryToAssign] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [running, setRunning] = useState(false);

  // Wait until typing pauses before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers({
        search: search || undefined,
        role: roleFilter === ALL ? undefined : roleFilter,
        country: countryFilter === ALL ? undefined : countryFilter,
        status: statusFilter === ALL ? undefined : (statusFilter as 'active' | 'inactive'),
        page,
        limit: PAGE_SIZE,
      });
      setUsers(data.users ?? []);
      setTotal(data.pagination?.total ?? 0);
      setPages(Math.max(data.pagination?.pages ?? 1, 1));
    } catch (error) {
      toast.error(`Failed to load users: ${errorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, countryFilter, statusFilter, page]);

  const loadCountries = useCallback(async () => {
    try {
      // Countries only get a record once they have activity or a verifier, so this stays small
      const data = await countryApi.getAll({ limit: 500 });
      setCountries(data.countries ?? []);
    } catch (error) {
      toast.error(`Failed to load country assignments: ${errorMessage(error)}`);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadCountries();
  }, [loadCountries]);

  // userId -> country codes the user verifies for
  const assignments = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const country of countries) {
      for (const entry of country.verifiers ?? []) {
        const id = verifierId(entry);
        if (!id) continue;
        map.set(String(id), [...(map.get(String(id)) ?? []), country.countryCode]);
      }
    }
    return map;
  }, [countries]);

  const changeFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  /* ---------------- ACTIONS ---------------- */

  const confirmRoleChange = () => {
    if (!roleTarget) return;
    const target = roleTarget;
    const role = newRole;
    setRoleTarget(null);
    setPendingAction({
      title: `Change ${target.username}'s role?`,
      description: `${target.username} will go from ${target.role} to ${role}.${
        role === 'admin' ? ' Admins can manage every user, including other admins.' : ''
      }`,
      confirmLabel: 'Change role',
      run: async () => {
        await adminApi.updateUser(target.id, { role });
        return `${target.username} is now ${role === 'admin' ? 'an' : 'a'} ${role}`;
      },
    });
  };

  const confirmActiveChange = (target: ManagedUser) => {
    const activate = !target.isActive;
    setPendingAction({
      title: `${activate ? 'Reactivate' : 'Deactivate'} ${target.username}?`,
      description: activate
        ? `${target.username} will be able to log in and use SourceWiki again.`
        : `${target.username} won't be able to log in or use SourceWiki until an admin reactivates the account.`,
      confirmLabel: activate ? 'Reactivate' : 'Deactivate',
      destructive: !activate,
      run: async () => {
        await adminApi.updateUser(target.id, { isActive: activate });
        return `${target.username} has been ${activate ? 'reactivated' : 'deactivated'}`;
      },
    });
  };

  const confirmAssign = () => {
    if (!countryTarget || !countryToAssign) return;
    const target = countryTarget;
    const code = countryToAssign;
    const name = getCountryName(code);
    setPendingAction({
      title: `Assign ${target.username} to ${name}?`,
      description: `${target.username} will be listed as a verifier for ${name}.`,
      confirmLabel: 'Assign',
      run: async () => {
        // A country only has a record once something happened there; create it first if needed
        if (!countries.some((country) => country.countryCode === code)) {
          try {
            await countryApi.create(code, name);
          } catch (error) {
            if (!errorMessage(error).includes('already exists')) throw error;
          }
        }
        await countryApi.assignVerifier(code, target.id);
        setCountryToAssign('');
        return `${target.username} is now a verifier for ${name}`;
      },
    });
  };

  const confirmRemove = (target: ManagedUser, code: string) => {
    const name = getCountryName(code);
    setPendingAction({
      title: `Remove ${target.username} from ${name}?`,
      description: `${target.username} will no longer be listed as a verifier for ${name}. Their role doesn't change.`,
      confirmLabel: 'Remove',
      destructive: true,
      run: async () => {
        await countryApi.removeVerifier(code, target.id);
        return `${target.username} was removed as a verifier for ${name}`;
      },
    });
  };

  const runPendingAction = async () => {
    if (!pendingAction) return;
    setRunning(true);
    try {
      const message = await pendingAction.run();
      toast.success(message);
      setPendingAction(null);
      await Promise.all([loadUsers(), loadCountries()]);
    } catch (error) {
      toast.error(errorMessage(error));
      setPendingAction(null);
    } finally {
      setRunning(false);
    }
  };

  /* ---------------- RENDER ---------------- */

  const assignedToTarget = countryTarget ? assignments.get(String(countryTarget.id)) ?? [] : [];
  const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold mb-1">User management</h1>
        <p className="text-muted-foreground">
          Change roles, deactivate or reactivate accounts, and assign verifiers to countries.
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="user-search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="user-search"
                  className="pl-10"
                  placeholder="Username or email"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-filter">Role</Label>
              <Select value={roleFilter} onValueChange={changeFilter(setRoleFilter)}>
                <SelectTrigger id="role-filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All roles</SelectItem>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role} className="capitalize">{role}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="country-filter">Country</Label>
              <Select value={countryFilter} onValueChange={changeFilter(setCountryFilter)}>
                <SelectTrigger id="country-filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All countries</SelectItem>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country.code} value={country.code}>{country.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status-filter">Status</Label>
              <Select value={statusFilter} onValueChange={changeFilter(setStatusFilter)}>
                <SelectTrigger id="status-filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Deactivated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>
            {loading ? 'Loading…' : `${total} ${total === 1 ? 'user' : 'users'} found`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">No users match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Verifies for</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isSelf = String(u.id) === String(currentUser?.id);
                    const verifies = assignments.get(String(u.id)) ?? [];
                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="font-medium">
                            {u.username}
                            {isSelf && <Badge variant="outline" className="ml-2">You</Badge>}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {u.email || (u.wikimediaUsername && (
                              <span className="inline-flex items-center gap-1">
                                <Globe className="h-3 w-3" /> {u.wikimediaUsername}
                              </span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {u.country ? (
                            <span className="inline-flex items-center gap-2">
                              <FlagIcon countryCode={u.country} countryName={getCountryName(u.country)} size="sm" />
                              {getCountryName(u.country)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Not set</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {verifies.length ? (
                            <div className="flex flex-wrap gap-1">
                              {verifies.map((code) => (
                                <Badge key={code} variant="outline" title={getCountryName(code)}>{code}</Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {u.isActive ? (
                            <Badge className="bg-green-100 text-green-800">Active</Badge>
                          ) : (
                            <Badge variant="destructive">Deactivated</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {isSelf ? (
                            <span className="text-sm text-muted-foreground">Can't edit yourself</span>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" aria-label={`Actions for ${u.username}`}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setNewRole(u.role);
                                    setRoleTarget(u);
                                  }}
                                >
                                  Change role
                                </DropdownMenuItem>
                                {u.role !== 'contributor' && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setCountryToAssign('');
                                      setCountryTarget(u);
                                    }}
                                  >
                                    Manage countries
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  className={u.isActive ? 'text-destructive' : undefined}
                                  onClick={() => confirmActiveChange(u)}
                                >
                                  {u.isActive ? 'Deactivate' : 'Reactivate'}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {!loading && total > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>Showing {firstShown}–{lastShown} of {total}</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span>Page {page} of {pages}</span>
                <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Change role */}
      <Dialog open={!!roleTarget} onOpenChange={(open) => !open && setRoleTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change role</DialogTitle>
            <DialogDescription>
              Choose a new role for {roleTarget?.username}. They are currently {roleTarget?.role === 'admin' ? 'an' : 'a'} {roleTarget?.role}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="new-role">Role</Label>
            <Select value={newRole} onValueChange={(value) => setNewRole(value as Role)}>
              <SelectTrigger id="new-role"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLES.map((role) => (
                  <SelectItem key={role} value={role} className="capitalize">{role}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleTarget(null)}>Cancel</Button>
            <Button disabled={newRole === roleTarget?.role} onClick={confirmRoleChange}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage verifier countries */}
      <Dialog open={!!countryTarget} onOpenChange={(open) => !open && setCountryTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Countries for {countryTarget?.username}</DialogTitle>
            <DialogDescription>Countries this user verifies sources for.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {assignedToTarget.length ? (
              <ul className="space-y-2">
                {assignedToTarget.map((code) => (
                  <li key={code} className="flex items-center justify-between rounded-md border px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <FlagIcon countryCode={code} countryName={getCountryName(code)} size="sm" />
                      {getCountryName(code)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${getCountryName(code)}`}
                      onClick={() => countryTarget && confirmRemove(countryTarget, code)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Not assigned to any country yet.</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="assign-country">Add a country</Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Select value={countryToAssign} onValueChange={setCountryToAssign}>
                    <SelectTrigger id="assign-country"><SelectValue placeholder="Select a country" /></SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.filter((country) => !assignedToTarget.includes(country.code)).map((country) => (
                        <SelectItem key={country.code} value={country.code}>{country.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button disabled={!countryToAssign} onClick={confirmAssign}>Assign</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation for every action */}
      <AlertDialog open={!!pendingAction} onOpenChange={(open) => !open && !running && setPendingAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>{pendingAction?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={running}>Cancel</AlertDialogCancel>
            {/* A plain button, so the dialog stays open while the request runs */}
            <Button
              variant={pendingAction?.destructive ? 'destructive' : 'default'}
              disabled={running}
              onClick={runPendingAction}
            >
              {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {pendingAction?.confirmLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
