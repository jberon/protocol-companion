import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { format, differenceInDays } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { 
  Bell, Calendar, CheckCircle2,
  MessageSquare, Menu, Plus, ChevronRight,
  Pill, LogOut, User as UserIcon, Thermometer, Loader2
} from 'lucide-react';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

function formatTime12h(time24: string): string {
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { usePatientCycles, useCycleSchedule, useUpdateScheduleItemStatus, useCreateSymptomLog } from "@/lib/queries";
import { logout } from "@/lib/api";
import logoImg from '@assets/generated_images/minimalist_medical_logo_with_abstract_dna_helix.png';

interface AuthUser {
  id: string;
  name: string;
  clinicId: string;
  role: string;
  patientId?: string;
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

export default function PatientDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [wellbeing, setWellbeing] = useState([5]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [symptomDialogOpen, setSymptomDialogOpen] = useState(false);
  
  const today = new Date();

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser) {
      setLocation('/');
      return;
    }
    setUser(storedUser);
  }, [setLocation]);

  const patientId = user?.patientId;
  const { data: cycles, isLoading: cyclesLoading } = usePatientCycles(patientId || '');
  const activeCycle = cycles?.find(c => c.status === 'active');
  
  const { data: scheduleItems, isLoading: scheduleLoading, refetch: refetchSchedule } = useCycleSchedule(activeCycle?.id || '');
  const updateStatus = useUpdateScheduleItemStatus();
  const createSymptomLog = useCreateSymptomLog();

  const cycleDay = activeCycle ? differenceInDays(today, new Date(activeCycle.startDate)) + 1 : 0;
  
  const todayTasks = scheduleItems?.filter(item => {
    const itemDate = new Date(item.date);
    return itemDate.toDateString() === today.toDateString();
  }) || [];
  
  const completedTasks = todayTasks.filter(t => t.status === 'completed').length;
  const progress = todayTasks.length > 0 ? (completedTasks / todayTasks.length) * 100 : 0;

  const handleTaskAction = async (taskId: string, status: 'completed' | 'skipped') => {
    try {
      await updateStatus.mutateAsync({ id: taskId, status });
      refetchSchedule();
      toast({
        title: status === 'completed' ? "Medication Taken" : "Task Skipped",
        description: status === 'completed' 
          ? "Great job! Keep up with your schedule." 
          : "We've noted this. Please contact your nurse if you need assistance.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleLogSymptom = async () => {
    if (!activeCycle || !patientId) return;
    
    try {
      await createSymptomLog.mutateAsync({
        cycleId: activeCycle.id,
        patientId: patientId,
        wellbeingScore: wellbeing[0],
        symptoms: selectedSymptoms,
        notes: symptomNotes || null,
      });
      
      toast({
        title: "Symptom Logged",
        description: "Your care team has been notified of your update.",
      });
      
      setSymptomDialogOpen(false);
      setWellbeing([5]);
      setSelectedSymptoms([]);
      setSymptomNotes('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms(prev => 
      prev.includes(symptom) 
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  if (!user || cyclesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const userInitials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2" data-testid="button-menu">
                  <Menu className="h-6 w-6 text-slate-600" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[80%] max-w-[300px]">
                <SheetTitle className="sr-only">{t('patient.navigationMenu')}</SheetTitle>
                <SheetDescription className="sr-only">{t('patient.navigationDescription')}</SheetDescription>
                <div className="flex flex-col h-full">
                  <div className="p-4 border-b">
                    <div className="flex items-center gap-3 mb-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary">{userInitials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold" data-testid="text-user-name">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{t('patient.cycleDay')} {cycleDay}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 py-4 space-y-1">
                    <Button variant="ghost" className="w-full justify-start gap-3" onClick={handleLogout} data-testid="button-logout">
                      <LogOut className="h-4 w-4" /> {t('common.logout')}
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <h1 className="font-heading font-semibold text-lg text-slate-900">{t('common.today')}</h1>
          </div>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5 text-slate-600" />
              <span className="absolute top-3 right-3 h-2 w-2 bg-red-500 rounded-full border border-white"></span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-none shadow-sm bg-linear-to-br from-primary to-teal-700 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <img src={logoImg} className="w-32 h-32" alt="Logo" />
            </div>
            <CardContent className="p-6 relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-teal-100 font-medium text-sm mb-1">{format(today, 'EEEE, MMMM do')}</p>
                  <h2 className="text-2xl font-heading font-bold" data-testid="text-cycle-day">{t('patient.cycleDay')} {cycleDay}</h2>
                </div>
                <div className="h-12 w-12 relative flex items-center justify-center">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="3"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="white"
                      strokeWidth="3"
                      strokeDasharray={`${progress}, 100`}
                    />
                  </svg>
                  <span className="absolute text-xs font-bold" data-testid="text-progress">{Math.round(progress)}%</span>
                </div>
              </div>
              <p className="text-sm text-teal-50">
                {progress === 100 
                  ? t('patient.noMedications')
                  : `${todayTasks.length - completedTasks} ${t('patient.tasksRemaining')}`}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-semibold text-slate-800">{t('patient.todaysSchedule')}</h3>
          </div>

          {scheduleLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : todayTasks.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="p-6 text-center text-slate-500">
                No tasks scheduled for today.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {todayTasks.map((task) => (
                <motion.div 
                  key={task.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  data-testid={`card-task-${task.id}`}
                >
                  <Card className={`border-l-4 shadow-xs ${task.status === 'completed' ? 'border-l-emerald-500 bg-emerald-50/50' : task.status === 'skipped' ? 'border-l-amber-500 bg-amber-50/50' : 'border-l-primary'}`}>
                    <CardContent className="p-4 flex items-start gap-4">
                      <div className={`mt-1 h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 
                        ${task.status === 'completed' 
                          ? 'border-emerald-500 bg-emerald-500 text-white' 
                          : task.status === 'skipped'
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-slate-300 text-transparent'}`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <h4 className={`font-semibold ${task.status !== 'pending' ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                            {task.title}
                          </h4>
                          {task.time && (
                            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{formatTime12h(task.time)}</span>
                          )}
                        </div>
                        {task.dosage && (
                          <p className="text-sm text-slate-500 mt-1">{task.dosage}</p>
                        )}
                        {task.description && (
                          <p className="text-sm text-slate-400 mt-1">{task.description}</p>
                        )}
                        
                        {task.status === 'pending' && (
                          <div className="mt-3 flex gap-2">
                            <Button 
                              size="sm" 
                              className="h-8 bg-primary hover:bg-primary/90"
                              onClick={() => handleTaskAction(task.id, 'completed')}
                              disabled={updateStatus.isPending}
                              data-testid={`button-take-${task.id}`}
                            >
                              {updateStatus.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('patient.take')}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8"
                              onClick={() => handleTaskAction(task.id, 'skipped')}
                              disabled={updateStatus.isPending}
                              data-testid={`button-skip-${task.id}`}
                            >
                              {t('patient.skip')}
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <Dialog open={symptomDialogOpen} onOpenChange={setSymptomDialogOpen}>
          <DialogTrigger asChild>
            <Card className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer" data-testid="card-symptom-log">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                    <Thermometer className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">How do you feel?</h4>
                    <p className="text-sm text-slate-500">Log symptoms daily</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </Button>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{t('patient.logDailySymptoms')}</DialogTitle>
              <DialogDescription>{t('patient.trackFeeling')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-3">
                <Label className="text-base">{t('patient.overallWellbeing')}: {wellbeing[0]}/10</Label>
                <div className="flex justify-between px-2 text-xs text-slate-500">
                  <span>{t('patient.terrible')}</span>
                  <span>{t('patient.great')}</span>
                </div>
                <Slider 
                  value={wellbeing} 
                  onValueChange={setWellbeing}
                  max={10} 
                  min={1}
                  step={1} 
                  className="w-full" 
                />
              </div>

              <div className="space-y-3">
                <Label className="text-base">{t('patient.symptoms')}</Label>
                <div className="grid grid-cols-2 gap-2">
                   {['Bloating', 'Headache', 'Nausea', 'Cramping', 'Fatigue', 'Hot Flashes', 'Mood Changes', 'Injection Site Pain'].map(s => (
                     <div 
                       key={s} 
                       className={`flex items-center space-x-2 border rounded-md p-3 cursor-pointer transition-colors ${selectedSymptoms.includes(s) ? 'bg-primary/10 border-primary' : 'hover:bg-slate-50'}`}
                       onClick={() => toggleSymptom(s)}
                       data-testid={`checkbox-symptom-${s.toLowerCase().replace(' ', '-')}`}
                     >
                       <Checkbox checked={selectedSymptoms.includes(s)} />
                       <span className="text-sm">{s}</span>
                     </div>
                   ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes for Nurse</Label>
                <Textarea 
                  id="notes" 
                  placeholder={t('patient.howFeeling')}
                  value={symptomNotes}
                  onChange={(e) => setSymptomNotes(e.target.value)}
                  data-testid="textarea-symptom-notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="submit" 
                onClick={handleLogSymptom} 
                className="w-full bg-primary"
                disabled={createSymptomLog.isPending}
                data-testid="button-submit-symptoms"
              >
                {createSymptomLog.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {t('patient.submitLog')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between items-center z-50">
        <button className="flex flex-col items-center gap-1 text-primary" data-testid="nav-today">
          <Calendar className="h-6 w-6" />
          <span className="text-[10px] font-medium">{t('common.today')}</span>
        </button>
        <button 
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-primary transition-colors"
          onClick={() => setLocation('/patient/messages')}
          data-testid="nav-messages"
        >
          <MessageSquare className="h-6 w-6" />
          <span className="text-[10px] font-medium">{t('common.messages')}</span>
        </button>
        <div className="-mt-8">
           <Button size="icon" className="h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 border-4 border-slate-50" onClick={() => setSymptomDialogOpen(true)}>
             <Plus className="h-6 w-6" />
           </Button>
        </div>
        <button className="flex flex-col items-center gap-1 text-slate-400" data-testid="nav-meds">
          <Pill className="h-6 w-6" />
          <span className="text-[10px] font-medium">Meds</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-slate-400" data-testid="nav-profile">
          <UserIcon className="h-6 w-6" />
          <span className="text-[10px] font-medium">Profile</span>
        </button>
      </nav>
    </div>
  );
}
