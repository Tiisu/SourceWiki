import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, Award, BookOpen, CheckCircle2, ChevronDown, Facebook,
  FileCheck2, Globe2, Instagram, Menu, Search, ShieldCheck, Users, X,
} from "lucide-react";
import { useAuth } from "../lib/auth-context";
import { submissionApi, userApi } from "../lib/api";
import { COUNTRIES } from "../lib/mock-data";
import { ThemeToggle } from "../components/ThemeToggle";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import "./LandingPage.css";

const sampleContributors = [
  { username: "KwameMensah", country: "Ghana", points: 130 },
  { username: "AmaOwusu", country: "Ghana", points: 75 },
  { username: "Tiisu Sharif", country: "Nigeria", points: 35 },
  { username: "Trizzygana", country: "Nigeria", points: 0 },
  { username: "Fine2faith", country: "Nigeria", points: 0 },
];

interface LeaderboardEntry {
  username: string;
  country?: string | null;
  points?: number | null;
}

const steps = [
  { icon: FileCheck2, number: "01", title: "Submit References", text: "Upload URLs or PDFs of sources you've used in Wikipedia articles. Categorize them as primary, secondary, or potentially unreliable." },
  { icon: ShieldCheck, number: "02", title: "Community Verification", text: "Country based verifiers review submissions for credibility, editorial standards, and reliability using established Wikipedia guidelines." },
  { icon: Award, number: "03", title: "Build Reputation", text: "Earn points and badges for contributions. Become a country expert and help maintain the world's largest encyclopedia." },
];

const features = [
  { icon: FileCheck2, title: "Source Categorization", text: "Classify sources as primary (original research), secondary (analysis/commentary), or unreliable based on Wikipedia standards." },
  { icon: Globe2, title: "Country Based Review", text: "Verifiers review sources from their region, ensuring cultural context and local expertise in source evaluation." },
  { icon: Search, title: "Searchable Directories", text: "Browse and search verified sources by country, category, publisher, or reliability status for easy reference." },
  { icon: Award, title: "Gamification System", text: "Earn points and unlock badges as you contribute. Track your progress and compete on country leaderboards." },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({ total: 2, contributors: 2, verified: 2 });
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>(sampleContributors);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Redirect logged-in users to their dashboard
  useEffect(() => {
    if (user) {
      // Verifiers and admins go to admin dashboard
      if (user.role === 'verifier' || user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        // Contributors go to directory (their main workspace)
        navigate('/directory', { replace: true });
      }
    }
  }, [user, navigate]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([submissionApi.getStats(), userApi.getLeaderboard(undefined, 5)])
      .then(([statsResult, leadersResult]) => {
        if (!active) return;
        if (statsResult.status === "fulfilled" && statsResult.value.success) {
          const data = statsResult.value.stats ?? {};
          setStats((current) => ({
            ...current,
            total: data.total ?? current.total,
            verified: data.approved ?? current.verified,
          }));
        }
        if (leadersResult.status === "fulfilled" && leadersResult.value.success) {
          const response = leadersResult.value;
          const users: LeaderboardEntry[] = Array.isArray(response.users) ? response.users : [];
          setStats((current) => ({
            ...current,
            contributors: response.total ?? response.count ?? users.length,
          }));
          if (users.length > 0) {
            setLeaders(users.slice(0, 5).map((entry) => ({
              username: entry.username,
              country: entry.country || "—",
              points: entry.points ?? 0,
            })));
          }
        }
      });
    return () => { active = false; };
  }, []);

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    navigate(`/directory${term ? `?search=${encodeURIComponent(term)}` : ""}`);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="sw-landing">
      <header className="sw-header">
        <div className="sw-shell sw-header-inner">
          <Link to="/" className="sw-brand" aria-label="SourceWiki home">
            <span className="sw-brand-icon"><BookOpen size={19} /></span>
            <span className="sw-brand-copy"><strong>SourceWiki</strong><small>Verified sources for Wikipedia</small></span>
          </Link>
          <nav className="sw-desktop-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <a href="#contributors">Community</a>
          </nav>
          <div className="sw-header-actions">
            <span className="sw-theme-toggle"><ThemeToggle /></span>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><button className="sw-login">My account <ChevronDown size={12} /></button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => navigate("/profile")}>My profile</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/submit")}>Submit a source</DropdownMenuItem>
                  {(user.role === "admin" || user.role === "verifier") && <DropdownMenuItem onClick={() => navigate("/admin")}>Verification dashboard</DropdownMenuItem>}
                  <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : <button className="sw-login" onClick={() => navigate("/auth?mode=login")}>Log in</button>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild><button className="sw-button sw-button-small sw-countries-trigger">All countries <ChevronDown size={14} /></button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="sw-countries-menu">
                {COUNTRIES.map((country) => <DropdownMenuItem key={country.code} onClick={() => navigate(`/country/${country.code}`)}><span className="sw-country-code">{country.code}</span><span>{country.name}</span></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <button className="sw-menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
        {menuOpen && <nav className="sw-mobile-nav" aria-label="Mobile navigation">
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="#features" onClick={closeMenu}>Features</a>
          <a href="#contributors" onClick={closeMenu}>Community</a>
          <details className="sw-mobile-countries"><summary>All countries <ChevronDown size={15} /></summary><div>{COUNTRIES.map((country) => <button key={country.code} onClick={() => { closeMenu(); navigate(`/country/${country.code}`); }}><span>{country.code}</span>{country.name}</button>)}</div></details>
          <button onClick={() => { closeMenu(); navigate("/directory"); }}>Browse directory</button>
          {user ? <>
            <button onClick={() => { closeMenu(); navigate("/profile"); }}>My profile</button>
            <button onClick={() => { closeMenu(); navigate("/submit"); }}>Submit a source</button>
            {(user.role === "admin" || user.role === "verifier") && <button onClick={() => { closeMenu(); navigate("/admin"); }}>Verification dashboard</button>}
            <button onClick={() => { closeMenu(); logout(); }}>Log out</button>
          </> : <button onClick={() => { closeMenu(); navigate("/auth"); }}>Create account</button>}
          <div className="sw-mobile-theme"><span>Appearance</span><ThemeToggle /></div>
        </nav>}
      </header>

      <nav className="sw-country-strip" aria-label="Browse countries">
        <div className="sw-country-strip-inner">{COUNTRIES.slice(0, 12).map((country) => <button key={country.code} onClick={() => navigate(`/country/${country.code}`)}><span>{country.code}</span>{country.name}</button>)}</div>
      </nav>

      <main>
        <section className="sw-hero sw-hero-centered">
          <div className="sw-shell sw-hero-center-content">
            <div className="sw-hero-breadcrumb"><span>SourceWiki</span><i /><span>Community Verified Sources</span></div>
            <h1>Community-Driven Reference<br className="sw-desktop-break" /> Verification For <span>Wikipedia</span></h1>
            <p className="sw-hero-subtitle">Help maintain the quality and reliability of Wikipedia sources through<br className="sw-desktop-break" /> collaborative verification by editors worldwide</p>
            <div className="sw-hero-actions">
              <form className="sw-search" onSubmit={search} role="search">
                <Search size={18} aria-hidden="true" />
                <input aria-label="Search verified sources" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by title, publisher or URL" />
                <button type="submit">Directory <ArrowRight size={15} /></button>
              </form>
              <button className="sw-browse-countries" onClick={() => navigate("/directory")}><Globe2 size={15} /> Browse Countries</button>
            </div>
          </div>
        </section>

        <section className="sw-stats-band sw-stats-cards" id="live-stats" aria-label="SourceWiki community statistics">
          <div className="sw-shell sw-stats-grid">
            {[
              { icon: CheckCircle2, value: stats.verified, label: "Verified Sources" },
              { icon: Users, value: stats.contributors, label: "Active Contributors" },
              { icon: FileCheck2, value: stats.total, label: "Total Submissions" },
            ].map(({ icon: Icon, value, label }) => <div className="sw-stat-card" key={label}><span className="sw-stat-card-label">{label}</span><Icon className="sw-stat-card-icon" size={19} /><strong>{value.toLocaleString()}</strong></div>)}
          </div>
        </section>

        <section className="sw-section sw-process" id="how-it-works"><div className="sw-shell">
          <div className="sw-process-heading"><span className="sw-process-kicker"><i /> How It Works</span><h2>How SourceWiki Works</h2><p>A simple process to build a trusted knowledge directory</p></div>
          <div className="sw-steps">{steps.map(({ icon: Icon, number, title, text }) => <article className="sw-step" key={number}><div className="sw-step-top"><span className="sw-step-icon"><Icon size={20} /></span></div><h3>{title}</h3><p>{text}</p></article>)}</div>
        </div></section>

        <section className="sw-section sw-feature-section" id="features"><div className="sw-shell">
          <div className="sw-feature-heading"><span className="sw-feature-kicker"><i /> Key Features</span><h2>Verified Sources, Trusted Knowledge</h2><p>Classify sources, verify with local experts, and reward contributors<br className="sw-desktop-break" /> who keep information accurate</p></div>
          <div className="sw-feature-pills"><span className="sw-pill-active"><FileCheck2 size={14} /> Source Verification</span><span><Globe2 size={14} /> Country Review</span><span><Users size={14} /> Community Reward</span></div>
          <div className="sw-feature-grid">{features.map(({ icon: Icon, title, text }, index) => <article className="sw-feature-card" key={title}><span className={`sw-feature-icon sw-feature-icon-${index + 1}`}><Icon size={19} /></span><div><h3>{title}</h3><p>{text}</p></div><span className="sw-feature-index">0{index + 1}</span></article>)}</div>
        </div></section>

        <section className="sw-about-section sw-about-centered" id="about"><div className="sw-shell">
          <div className="sw-about-heading"><span className="sw-about-kicker"><i /> About Us</span><h2>About SourceWiki</h2><p>A community-built directory of verified sources for Wikipedia</p></div>
          <div className="sw-about-metrics">
            <article className="sw-about-metric"><span className="sw-about-metric-icon"><FileCheck2 size={16} /></span><strong>250k</strong><span>Verified Sources</span></article>
            <article className="sw-about-metric"><span className="sw-about-metric-icon"><Globe2 size={16} /></span><strong>100+</strong><span>Countries</span></article>
            <article className="sw-about-metric"><span className="sw-about-metric-icon"><Users size={16} /></span><strong>10k+</strong><span>Contributors</span></article>
          </div>
        </div></section>

        <section className="sw-section sw-leaders sw-leaders-centered" id="contributors"><div className="sw-shell">
          <div className="sw-leader-heading"><span className="sw-leader-kicker"><i /> Top Contributors</span><h2>Leading Contributors</h2><p>Our top verifiers check sources, confirm facts, and earn points for<br className="sw-desktop-break" /> keeping SourceWiki accurate and trusted</p></div>
          <div className="sw-leaderboard">{leaders.map((entry, index) => <div className="sw-leader-row" key={`${entry.username}-${index}`}><span className={`sw-rank ${index === 0 ? "sw-rank-first" : ""}`}>{String(index + 1).padStart(2, "0")}</span><span className="sw-leader-name"><b>{entry.username}</b></span><span className="sw-leader-country"><Globe2 size={13} /> {entry.country}</span><span className="sw-points">{entry.points}</span><CheckCircle2 className="sw-leader-check" size={14} /></div>)}</div>
          <button className="sw-text-link sw-all-contributors" onClick={() => navigate("/directory")}>Meet the community <ArrowRight size={16} /></button>
        </div></section>

        <section className="sw-cta-section"><div className="sw-shell sw-cta"><div><span className="sw-cta-mark"><BookOpen size={48} strokeWidth={1.8} /></span><div><h2>Ready To Get Started?</h2><p>Join our community of Wikipedia editors dedicated to maintaining high-quality,<br className="sw-desktop-break" /> verifiable references.</p></div></div><button className="sw-button sw-cta-button" onClick={() => navigate(user ? "/submit" : "/auth")}>{user ? "Submit a reference" : "Create Free Account"}<span className="sw-cta-arrow"><ArrowRight size={14} /></span></button></div></section>
      </main>

      <footer className="sw-footer sw-footer-reference"><div className="sw-shell">
        <div className="sw-footer-main">
          <div className="sw-footer-about"><h2>About WikiSource Verifier</h2><p>A community-driven platform for verifying Wikipedia references and maintaining source quality standards.</p></div>
          <div className="sw-footer-col"><b>Quick Links</b><button onClick={() => navigate("/directory")}>Browse Directories</button><button onClick={() => navigate(user ? "/submit" : "/auth")}>Submit Reference</button><button onClick={() => navigate("/auth")}>Login / Register</button></div>
          <div className="sw-footer-col"><b>Resources</b><a href="https://en.wikipedia.org/wiki/Wikipedia:Verifiability">Wikipedia Verifiability Guidelines</a><a href="https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources">Reliable Sources Policy</a><a href="#how-it-works">Community Guidelines</a></div>
        </div>
        <div className="sw-footer-bottom"><span className="sw-footer-copyright"><BookOpen size={14} /> &copy; 2026 All rights reserved.</span><span className="sw-footer-socials" aria-hidden="true"><Facebook size={12} /><Instagram size={12} /><X size={12} /></span></div>
      </div></footer>
    </div>
  );
};
