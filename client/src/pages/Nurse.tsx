import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  Search, Bell, Filter, ArrowUpRight, 
  AlertTriangle, Clock, Users, LayoutDashboard,
  MessageSquare, LogOut, Loader2, ChevronRight
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useNurseDashboard } from "@/lib/queries";
import { logout } from "@/lib/api";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import logoImg from '@assets/generated_images/minimalist_medical_logo_with_abstract_dna_helix.png';

interface AuthUser {
  id: string;
  name: string;
  clinicId: string;
  role: string;
}

function getStoredUser(): AuthUser | null {
  const stored = localStorage.getItem('auth_user');
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export default function NurseDashboard() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser || storedUser.role !== 'nurse') {
      setLocation('/');
      return;
    }
    setUser(storedUser);
  }, [setLocation]);

  const { data: dashboardData, isLoading } = useNurseDashboard();

  const getRiskColor = (score: number) => {
    if (score >= 60) return 'text-red-600 bg-red-50 border-red-100';
    if (score >= 30) return 'text-orange-600 bg-orange-50 border-orange-100';
    return 'text-emerald-600 bg-emerald-50 border-emerald-100';
  };

  const getRiskBadge = (score: number) => {
    if (score >= 60) return { label: 'High Risk', variant: 'destructive' as const };
    if (score >= 30) return { label: 'Moderate', variant: 'secondary' as const };
    return { label: 'Low Risk', variant: 'outline' as const };
  };

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  const filteredPatients = dashboardData?.patients.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = dashboardData?.stats || { highRiskCount: 0, pendingActions: 0, activeCycles: 0 };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col fixed inset-y-0 z-50">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
           <img src={logoImg} className="w-8 h-8" alt="Logo" />
           <span className="font-bold text-slate-900 tracking-tight">Protocol</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          <Button variant="ghost" className="w-full justify-start gap-3 bg-primary/5 text-primary font-medium" data-testid="nav-dashboard">
            <LayoutDashboard className="h-4 w-4" /> {t('nurse.dashboard')}
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-600 hover:text-slate-900" onClick={() => setLocation('/nurse/patients')} data-testid="nav-patients">
            <Users className="h-4 w-4" /> {t('nurse.patients')}
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-600 hover:text-slate-900" onClick={() => setLocation('/nurse/inbox')} data-testid="nav-inbox">
            <MessageSquare className="h-4 w-4" /> {t('common.messages')} <Badge className="ml-auto bg-primary text-white">4</Badge>
          </Button>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-500" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="h-4 w-4" /> {t('common.logout')}
          </Button>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-heading">{t('nurse.dashboard')}</h1>
            <p className="text-slate-500">Welcome back, {user.name}.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search patients..." 
                className="pl-9 bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <LanguageSwitcher />
            <Button variant="outline" size="icon" className="bg-white">
              <Bell className="h-4 w-4 text-slate-600" />
            </Button>
            <Avatar className="h-9 w-9 border border-slate-200">
              <AvatarFallback className="bg-blue-100 text-blue-700">
                {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white border-slate-200 shadow-xs" data-testid="card-high-risk">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{t('nurse.highRisk')}</p>
                <h3 className="text-2xl font-bold text-slate-900" data-testid="text-high-risk-count">{stats.highRiskCount}</h3>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border-slate-200 shadow-xs" data-testid="card-pending">
             <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-orange-50 flex items-center justify-center text-orange-600">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{t('nurse.pendingActions')}</p>
                <h3 className="text-2xl font-bold text-slate-900" data-testid="text-pending-count">{stats.pendingActions}</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-xs" data-testid="card-active-cycles">
             <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{t('nurse.activeCycles')}</p>
                <h3 className="text-2xl font-bold text-slate-900" data-testid="text-active-count">{stats.activeCycles}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">Today's Risk List</CardTitle>
              <CardDescription>Patients prioritized by adherence risk score</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 gap-2" data-testid="button-filter">
                <Filter className="h-3.5 w-3.5" /> Filter
              </Button>
              <Button variant="outline" size="sm" className="h-8 gap-2" data-testid="button-export">
                <ArrowUpRight className="h-3.5 w-3.5" /> Export
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {filteredPatients.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                {searchQuery ? 'No patients match your search.' : 'No active patient cycles found.'}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[250px]">{t('nurse.patients')}</TableHead>
                    <TableHead>Protocol</TableHead>
                    <TableHead>{t('nurse.cycleDay')}</TableHead>
                    <TableHead>{t('nurse.riskScore')}</TableHead>
                    <TableHead>Primary Drivers</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((patient) => {
                    const riskBadge = getRiskBadge(patient.riskScore);
                    return (
                      <TableRow 
                        key={patient.id} 
                        className="group cursor-pointer hover:bg-slate-50/80"
                        onClick={() => setLocation(`/nurse/patient/${patient.id}`)}
                        data-testid={`row-patient-${patient.id}`}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border">
                              <AvatarFallback className="bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 text-sm">
                                {patient.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-slate-900">{patient.name}</p>
                              <p className="text-xs text-slate-500">{patient.email || 'No email'}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-slate-700">{patient.protocol}</span>
                          {patient.protocolVersion && (
                            <span className="text-xs text-slate-400 ml-1">v{patient.protocolVersion}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">Day {patient.cycleDay}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md border ${getRiskColor(patient.riskScore)}`}>
                            <span className="font-bold text-sm">{patient.riskScore}</span>
                            <span className="text-xs">/100</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {patient.riskFactors.length > 0 ? (
                              patient.riskFactors.slice(0, 2).map((factor, i) => (
                                <Badge key={i} variant="secondary" className="text-xs whitespace-nowrap">
                                  {factor}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-sm text-slate-400">No issues</span>
                            )}
                            {patient.riskFactors.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{patient.riskFactors.length - 2} more
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            data-testid={`button-view-${patient.id}`}
                          >
                            View <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
