import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, HashRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Applications from "./pages/Applications";
import Candidates from "./pages/Candidates";
import ApplicantDetail from "./pages/ApplicantDetail";
import Jobs from "./pages/Jobs";
import DashboardLayout from "./layouts/DashboardLayout";
import NotFound from "./pages/NotFound";
import CreateApplications from "./pages/CreateApplications";
import ProtectedRoute from "./routes/ProtectedRoutes";
import ApplicationFlowWrapper from "./pages/ApplicantInterview/ApplicationFlowWrapper ";

const queryClient = new QueryClient();

const PublicRoute = ({ children }: { children: JSX.Element }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const App = () => (
  <QueryClientProvider client={queryClient} >
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Index />} />

            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />

            <Route
              path="/application/apply"
              element={<ApplicationFlowWrapper />}
            />

            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route
                path="/create-applications"
                element={<CreateApplications />}
              />
              <Route path="/applications" element={<Applications />} />
              <Route path="/candidates" element={<Candidates />} />
              <Route path="/candidates/:applicationId" element={<ApplicantDetail />} />
              <Route path="/jobs" element={<Jobs />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </HashRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
