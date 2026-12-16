import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  FileText, Settings, Users, Plus, 
  ChevronRight, Calendar, BarChart, LogOut, Loader2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { useProtocols } from "@/lib/queries";
import { logout } from "@/lib/api";
import { format } from 'date-fns';
import logoImg from '@assets/generated_images/minimalist_medical_logo_with_abstract_dna_helix.png';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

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

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser || storedUser.role !== 'admin') {
      setLocation('/');
      return;
    }
    setUser(storedUser);
  }, [setLocation]);

  const { data: protocols, isLoading } = useProtocols();

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const userInitials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:flex flex-col fixed inset-y-0 z-50">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
           <img src={logoImg} className="w-8 h-8 opacity-90 invert grayscale" alt="Logo" />
           <span className="font-bold text-white tracking-tight">{t('admin.dashboard')}</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          <Button variant="ghost" className="w-full justify-start gap-3 bg-white/10 text-white font-medium hover:bg-white/15 hover:text-white" data-testid="nav-templates">
            <FileText className="h-4 w-4" /> {t('admin.protocolTemplates')}
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white hover:bg-white/5" onClick={() => setLocation('/admin/staff')} data-testid="nav-staff">
            <Users className="h-4 w-4" /> Staff
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white hover:bg-white/5" onClick={() => setLocation('/admin/rules')} data-testid="nav-settings">
            <Settings className="h-4 w-4" /> {t('admin.escalationRules')}
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white hover:bg-white/5" onClick={() => setLocation('/admin/reports')} data-testid="nav-reports">
            <BarChart className="h-4 w-4" /> Reports
          </Button>
        </nav>

        <div className="p-4 border-t border-slate-800">
           <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="h-4 w-4" /> {t('common.logout')}
          </Button>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-heading">{t('admin.protocolTemplates')}</h1>
            <p className="text-slate-500">Manage and publish clinical protocols.</p>
          </div>
          <div className="flex items-center gap-4">
            <Button className="bg-primary hover:bg-primary/90 shadow-sm gap-2" onClick={() => setLocation('/admin/protocol/new')} data-testid="button-new-template">
              <Plus className="h-4 w-4" /> {t('admin.createProtocol')}
            </Button>
            <LanguageSwitcher />
            <Avatar className="h-9 w-9 border border-slate-200">
              <AvatarFallback className="bg-slate-900 text-white">{userInitials}</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {protocols?.map((protocol) => (
            <Card 
              key={protocol.id} 
              className="group hover:border-primary/50 transition-all hover:shadow-md cursor-pointer bg-white"
              data-testid={`card-protocol-${protocol.id}`}
            >
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className="bg-slate-50 text-slate-600 font-normal">
                    {protocol.type}
                  </Badge>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
                    Published
                  </Badge>
                </div>
                <CardTitle className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors">
                  {protocol.name}
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {protocol.description || 'No description provided'}
                </CardDescription>
              </CardHeader>
              <CardContent className="py-2">
                 <div className="text-sm text-slate-500 space-y-2">
                   <div className="flex items-center gap-2">
                     <Calendar className="h-3.5 w-3.5" />
                     Created {format(new Date(protocol.createdAt!), 'MMM d, yyyy')}
                   </div>
                 </div>
              </CardContent>
              <CardFooter className="pt-4 border-t border-slate-50">
                <Button 
                  variant="ghost" 
                  className="w-full justify-between text-slate-600 hover:text-primary px-0" 
                  onClick={() => setLocation(`/admin/protocol/${protocol.id}`)}
                  data-testid={`button-edit-${protocol.id}`}
                >
                  Edit Configuration <ChevronRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}

          <Card 
            className="border-dashed border-2 border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-primary/30 transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[250px] text-slate-400 hover:text-primary"
            onClick={() => setLocation('/admin/protocol/new')}
            data-testid="card-new-protocol"
          >
            <div className="h-12 w-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-3 shadow-xs">
              <Plus className="h-6 w-6" />
            </div>
            <p className="font-medium">{t('admin.createProtocol')}</p>
          </Card>
        </div>
      </main>
    </div>
  );
}
