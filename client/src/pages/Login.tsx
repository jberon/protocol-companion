import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { User, Shield, Stethoscope, ChevronRight, Loader2 } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import logoImg from '@assets/generated_images/minimalist_medical_logo_with_abstract_dna_helix.png';
import bgImg from '@assets/generated_images/clean_medical_office_background.png';

async function loginUser(username: string, password: string) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }
  return response.json();
}

export default function LoginPage() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    if (redirected) return;
    
    const stored = localStorage.getItem('auth_user');
    if (stored) {
      try {
        const user = JSON.parse(stored);
        const routeMap: Record<string, string> = {
          'admin': '/admin',
          'nurse': '/nurse',
          'patient': '/patient',
        };
        setRedirected(true);
        window.location.href = routeMap[user.role] || '/';
      } catch {
        localStorage.removeItem('auth_user');
      }
    }
  }, [redirected]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const userData = await loginUser(username, password);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      toast({
        title: "Welcome back!",
        description: "Login successful",
      });
      const routeMap: Record<string, string> = {
        'admin': '/admin',
        'nurse': '/nurse',
        'patient': '/patient',
      };
      setLocation(routeMap[userData.role] || '/');
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (demoUsername: string) => {
    setIsLoading(true);
    try {
      const userData = await loginUser(demoUsername, 'demo123');
      localStorage.setItem('auth_user', JSON.stringify(userData));
      const routeMap: Record<string, string> = {
        'admin': '/admin',
        'nurse1': '/nurse',
        'patient1': '/patient',
      };
      setLocation(routeMap[demoUsername] || '/');
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const roles = [
    { 
      id: 'patient1', 
      title: 'Patient Portal', 
      icon: User, 
      color: 'bg-teal-50 text-teal-700',
      desc: 'View schedule, log symptoms, and track progress.'
    },
    { 
      id: 'nurse1', 
      title: 'Nurse Dashboard', 
      icon: Stethoscope, 
      color: 'bg-blue-50 text-blue-700',
      desc: 'Monitor patient risk, manage tasks, and communication.'
    },
    { 
      id: 'admin', 
      title: 'Admin Console', 
      icon: Shield, 
      color: 'bg-slate-50 text-slate-700',
      desc: 'Configure protocols, manage staff, and settings.'
    }
  ];

  return (
    <div className="min-h-screen w-full flex relative overflow-hidden bg-slate-50">
      <div className="absolute inset-0 z-0">
        <img src={bgImg} alt="Medical Office" className="w-full h-full object-cover opacity-40 blur-sm" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-50/90 to-slate-50/70" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-center p-6 gap-12">
        
        <div className="flex-1 space-y-8 max-w-md">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-white shadow-sm p-2 flex items-center justify-center border border-slate-100">
                  <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Protocol Companion</h1>
              </div>
              <LanguageSwitcher />
            </div>
            
            <div className="space-y-4">
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-slate-900 leading-tight">
                Modern care for <span className="text-primary">complex journeys</span>.
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                The integrated platform for IVF clinics to manage protocols, monitor adherence, and guide patients through every step.
              </p>
            </div>

            <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                Clinic-isolated data
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                Role-based access
              </div>
            </div>
          </motion.div>
        </div>

        <div className="flex-1 w-full max-w-md">
          {showLogin ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
              <Card className="border-slate-200">
                <CardContent className="p-6">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="username">{t('auth.username')}</Label>
                      <Input
                        id="username"
                        data-testid="input-username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={t('auth.username')}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">{t('auth.password')}</Label>
                      <Input
                        id="password"
                        type="password"
                        data-testid="input-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t('auth.password')}
                        required
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={isLoading}
                      data-testid="button-login"
                    >
                      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {t('auth.signIn')}
                    </Button>
                  </form>
                </CardContent>
              </Card>
              <Button 
                variant="ghost" 
                className="w-full"
                onClick={() => setShowLogin(false)}
              >
                Back to demo access
              </Button>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-4"
            >
              <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Quick Demo Access</p>
              
              {roles.map((role, idx) => (
                <motion.div
                  key={role.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + (idx * 0.1) }}
                >
                  <Card 
                    className="group cursor-pointer hover:shadow-md transition-all duration-300 border-slate-200 hover:border-primary/30"
                    onClick={() => !isLoading && quickLogin(role.id)}
                    data-testid={`card-login-${role.id}`}
                  >
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className={`h-12 w-12 rounded-lg ${role.color} flex items-center justify-center shrink-0`}>
                        {isLoading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <role.icon className="h-6 w-6" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 group-hover:text-primary transition-colors">{role.title}</h3>
                        <p className="text-sm text-slate-500 line-clamp-1">{role.desc}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-primary transition-colors" />
                    </CardContent>
                  </Card>
                </motion.div>
              ))}

              <div className="pt-4">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setShowLogin(true)}
                  data-testid="button-show-login"
                >
                  Sign in with credentials
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
