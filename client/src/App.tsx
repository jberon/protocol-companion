import { Switch, Route, Redirect } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider, useAuth } from "@/lib/auth";
import LoginPage from "@/pages/Login";
import PatientDashboard from "@/pages/Patient";
import NurseDashboard from "@/pages/Nurse";
import NursePatientDetail from "@/pages/NursePatientDetail";
import NursePatients from "@/pages/NursePatients";
import AdminDashboard from "@/pages/Admin";
import AdminStaff from "@/pages/AdminStaff";
import AdminReports from "@/pages/AdminReports";
import ProtocolBuilder from "@/pages/ProtocolBuilder";
import Messaging from "@/pages/Messaging";
import RiskRules from "@/pages/RiskRules";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, allowedRoles }: { component: React.ComponentType; allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!user) {
    return <Redirect to="/" />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Redirect to="/" />;
  }
  
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LoginPage} />
      <Route path="/patient">
        <ProtectedRoute component={PatientDashboard} allowedRoles={['patient']} />
      </Route>
      <Route path="/patient/messages">
        <ProtectedRoute component={Messaging} allowedRoles={['patient']} />
      </Route>
      <Route path="/nurse">
        <ProtectedRoute component={NurseDashboard} allowedRoles={['nurse', 'admin']} />
      </Route>
      <Route path="/nurse/inbox">
        <ProtectedRoute component={Messaging} allowedRoles={['nurse', 'admin']} />
      </Route>
      <Route path="/nurse/patient/:id">
        <ProtectedRoute component={NursePatientDetail} allowedRoles={['nurse', 'admin']} />
      </Route>
      <Route path="/nurse/patients">
        <ProtectedRoute component={NursePatients} allowedRoles={['nurse', 'admin']} />
      </Route>
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/rules">
        <ProtectedRoute component={RiskRules} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/staff">
        <ProtectedRoute component={AdminStaff} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute component={AdminReports} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/protocol/new">
        <ProtectedRoute component={ProtocolBuilder} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/protocol/:id">
        <ProtectedRoute component={ProtocolBuilder} allowedRoles={['admin']} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Toaster />
        <Router />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
