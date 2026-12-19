import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { BookOpen, ChevronDown, Globe2, Menu } from "lucide-react";
import { useAuth } from "../lib/auth-context";
import { COUNTRIES } from "../lib/mock-data";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { SubmissionModal } from "./SubmissionModal";
import "./Navigation.css";

export const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const selectCountry = (code: string) => { setMenuOpen(false); navigate(`/country/${code}`); };

  // Listen for state changes from /submit redirect
  useEffect(() => {
    const state = location.state as any;
    if (state?.openSubmissionModal && user) {
      setSubmissionModalOpen(true);
      // Clear the state to prevent modal reopening on navigation
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, user, navigate]);

  return (
    <header className="app-nav">
      <div className="app-nav-inner">
        <Link to="/" className="app-nav-brand" aria-label="SourceWiki home">
          <span className="app-nav-mark"><BookOpen size={18} /></span>
          <span><strong>SourceWiki</strong><small>Verified sources for Wikipedia</small></span>
        </Link>
        <nav className="app-nav-links" aria-label="Main navigation">
          <a href="/#features">Features</a><a href="/#about">About Us</a><a href="/#contributors">Contributors</a>
        </nav>
        <div className="app-nav-actions">
          <Link to="/directory" className="app-nav-directory">Directory</Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button className="app-nav-countries"><Globe2 size={14} /> All Countries <ChevronDown size={13} /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="app-nav-country-menu">{COUNTRIES.map((country) => <DropdownMenuItem key={country.code} onClick={() => selectCountry(country.code)}><span className="app-nav-country-code">{country.code}</span>{country.name}</DropdownMenuItem>)}</DropdownMenuContent>
          </DropdownMenu>
          <span className="app-nav-theme"><ThemeToggle /></span>
          {user && (user.role === 'verifier' || user.role === 'admin') && <NotificationBell />}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><button className="app-nav-login">My Account <ChevronDown size={12} /></button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate("/profile")}>My Profile</DropdownMenuItem>
                {user.role === 'contributor' && <DropdownMenuItem onClick={() => setSubmissionModalOpen(true)}>Submit a source</DropdownMenuItem>}
                {(user.role === "admin" || user.role === "verifier") && <DropdownMenuItem onClick={() => navigate("/admin")}>Verification dashboard</DropdownMenuItem>}
                {user.role === "admin" && <DropdownMenuItem onClick={() => navigate("/admin/users")}>User management</DropdownMenuItem>}
                <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <button className="app-nav-login" onClick={() => navigate("/auth?mode=login")}>Login</button>}
          {user && <button className="app-nav-logout" onClick={logout}>Log out</button>}
        </div>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild><button className="app-nav-menu-toggle" aria-label="Open navigation menu"><Menu size={20} /></button></SheetTrigger>
          <SheetContent side="right" className="app-nav-drawer">
            <SheetHeader><SheetTitle>SourceWiki</SheetTitle></SheetHeader>
            <nav aria-label="Mobile navigation" className="app-nav-mobile-links">
              <Link to="/directory" onClick={() => setMenuOpen(false)}>Directory</Link>
              <a href="/#features" onClick={() => setMenuOpen(false)}>Features</a>
              <a href="/#about" onClick={() => setMenuOpen(false)}>About Us</a>
              <a href="/#contributors" onClick={() => setMenuOpen(false)}>Contributors</a>
              <details className="app-nav-mobile-countries"><summary>All Countries <ChevronDown size={14} /></summary><div>{COUNTRIES.map((country) => <button key={country.code} onClick={() => selectCountry(country.code)}><span>{country.code}</span>{country.name}</button>)}</div></details>
              <button onClick={() => { setMenuOpen(false); navigate(user ? "/profile" : "/auth?mode=login"); }}>{user ? "My Profile" : "Login"}</button>
              {user && user.role === 'contributor' && <button onClick={() => { setMenuOpen(false); setSubmissionModalOpen(true); }}>Submit a source</button>}
              {user && (user.role === "admin" || user.role === "verifier") && <button onClick={() => { setMenuOpen(false); navigate("/admin"); }}>Verification dashboard</button>}
              {user && user.role === "admin" && <button onClick={() => { setMenuOpen(false); navigate("/admin/users"); }}>User management</button>}
              {user && <button onClick={() => { setMenuOpen(false); logout(); }}>Log out</button>}
              <div className="app-nav-mobile-theme"><span>Appearance</span><ThemeToggle /></div>
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      {/* Submission Modal */}
      {user && <SubmissionModal open={submissionModalOpen} onOpenChange={setSubmissionModalOpen} />}
    </header>
  );
};
