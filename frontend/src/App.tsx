
import React, { useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";

import { AuthProvider } from "./lib/auth-context";
import { ThemeProvider } from "./lib/theme-context";
import { Navigation } from "./components/Navigation";
import { ProtectedRoute } from "./components/ProtectedRoute";

import {
  LandingPage,
  AuthPage,
  SubmissionForm,
  AdminDashboard,
  PublicDirectory,
  UserProfile,
  CountryPage,
  NotFound,
  SourceDetail,
} from "./pages";

import { Toaster } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import { initializeData } from "./lib/mock-data";

function AppContent() {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";

  useEffect(() => {
    initializeData();
  }, []);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background flex flex-col">
        {!isLandingPage && <Navigation />}

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/directory" element={<PublicDirectory />} />
            <Route
              path="/country/:countryCode"
              element={<CountryPage />}
            />
            <Route
              path="/sources/:id"
              element={<SourceDetail />}
            />

            {/* Protected Routes - Require Authentication */}
            <Route
              path="/submit"
              element={
                <ProtectedRoute>
                  <SubmissionForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              }
            />

            {/* Admin/Verifier Only Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRoles={["admin", "verifier"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <Toaster position="top-right" />

        {!isLandingPage && (
          <footer className="border-t mt-16 bg-card">
            <div className="max-w-7xl mx-auto px-4 py-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <h3 className="mb-3">About WikiSourceVerifier</h3>
                  <p className="text-sm text-muted-foreground">
                    A community-driven platform for verifying Wikipedia
                    references and maintaining source quality standards.
                  </p>
                </div>

                <div>
                  <h3 className="mb-3">Quick Links</h3>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link to="/directory" className="hover:underline">
                        Browse Directory
                      </Link>
                    </li>
                    <li>
                      <Link to="/submit" className="hover:underline">
                        Submit Reference
                      </Link>
                    </li>
                    <li>
                      <Link to="/auth" className="hover:underline">
                        Login / Register
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="mb-3">Resources</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>
                      <a
                        href="https://en.wikipedia.org/wiki/Wikipedia:Verifiability"
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        Wikipedia Verifiability Guidelines
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources"
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        Reliable Sources Policy
                      </a>
                    </li>
                    <li>
                      <Link to="/#how-it-works" className="hover:underline">
                        Community Guidelines
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
                <p>
                  © 2025 WikiSourceVerifier. Built for the Wikipedia community.
                </p>
                <p className="mt-2">
                  This platform is connected to a real backend service.
                </p>
              </div>
            </div>
          </footer>
        )}
      </div>
    </TooltipProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
