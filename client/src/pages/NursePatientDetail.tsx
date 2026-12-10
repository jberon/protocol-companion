import { useState, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { 
  ArrowLeft, AlertTriangle, CheckCircle2, XCircle, Clock,
  MessageSquare, Calendar, Activity, Send, Loader2, Phone, Mail, Languages
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useNursePatientDetail, useCreateMessage, useScripts } from "@/lib/queries";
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

export default function NursePatientDetail() {
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const patientId = params.id;
  const { toast } = useToast();
  
  const { t } = useTranslation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser || storedUser.role !== 'nurse') {
      setLocation('/');
      return;
    }
    setUser(storedUser);
  }, [setLocation]);

  const { data, isLoading, refetch } = useNursePatientDetail(patientId || '');
  const { data: scripts } = useScripts();
  const createMessage = useCreateMessage();

  const getRiskColor = (score: number) => {
    if (score >= 60) return 'text-red-600 bg-red-50 border-red-200';
    if (score >= 30) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-emerald-600 bg-emerald-50 border-emerald-200';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'skipped':
        return <XCircle className="h-4 w-4 text-amber-500" />;
      default:
        return <Clock className="h-4 w-4 text-slate-400" />;
    }
  };

  const handleSendMessage = async () => {
    if (!data?.cycle || !messageText.trim()) return;
    
    try {
      await createMessage.mutateAsync({
        cycleId: data.cycle.id,
        text: messageText,
      });
      setMessageText('');
      refetch();
      toast({
        title: "Message Sent",
        description: "Your message has been sent to the patient.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const insertCannedResponse = (scriptContent: string) => {
    setMessageText(scriptContent);
  };

  const handleTranslateMessage = async () => {
    if (!messageText.trim() || !user) return;
    
    setIsTranslating(true);
    try {
      const storedUser = localStorage.getItem('user');
      const userData = storedUser ? JSON.parse(storedUser) : null;
      
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-ID': userData?.id || '',
          'X-Clinic-ID': userData?.clinicId || '',
          'X-User-Role': userData?.role || '',
        },
        body: JSON.stringify({ text: messageText, targetLanguage: 'Spanish' }),
      });
      
      if (!response.ok) throw new Error('Translation failed');
      
      const { translatedText } = await response.json();
      setMessageText(translatedText);
      toast({
        title: t('nurse.translate'),
        description: "Message translated to Spanish",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not translate message",
        variant: "destructive",
      });
    } finally {
      setIsTranslating(false);
    }
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500">Patient not found.</p>
      </div>
    );
  }

  const { patient, cycle, scheduleItems, symptomLogs, messages, riskScore, riskFactors, stats } = data;
  const adherenceRate = stats.totalTasks > 0 
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100) 
    : 100;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/nurse')} data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-slate-100">
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-semibold">
                  {patient.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-xl font-bold text-slate-900" data-testid="text-patient-name">{patient.name}</h1>
                <p className="text-sm text-slate-500">{patient.email || 'No email provided'}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="gap-2" data-testid="button-call">
              <Phone className="h-4 w-4" /> Call
            </Button>
            <Button variant="outline" size="sm" className="gap-2" data-testid="button-email">
              <Mail className="h-4 w-4" /> Email
            </Button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-white" data-testid="card-risk-score">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-12 w-12 rounded-lg flex items-center justify-center border ${getRiskColor(riskScore)}`}>
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Risk Score</p>
                <p className="text-2xl font-bold" data-testid="text-risk-score">{riskScore}/100</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="card-cycle-day">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-200">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Cycle Day</p>
                <p className="text-2xl font-bold">{cycle?.cycleDay || 'N/A'}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="card-adherence">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg flex items-center justify-center bg-emerald-50 text-emerald-600 border border-emerald-200">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Adherence</p>
                <p className="text-2xl font-bold">{adherenceRate}%</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white" data-testid="card-protocol">
            <CardContent className="p-4">
              <p className="text-sm text-slate-500">Protocol</p>
              <p className="font-semibold text-slate-900 truncate">{cycle?.protocol || 'No active cycle'}</p>
              <p className="text-xs text-slate-400">v{cycle?.protocolVersion}</p>
            </CardContent>
          </Card>
        </div>

        {riskFactors.length > 0 && (
          <Card className="bg-red-50 border-red-200">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-800">Risk Factors</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {riskFactors.map((factor, i) => (
                      <Badge key={i} variant="outline" className="bg-white border-red-200 text-red-700">
                        {factor}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Tabs defaultValue="schedule" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="schedule">Schedule</TabsTrigger>
                <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>

              <TabsContent value="schedule">
                <Card className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-base">Medication Schedule</CardTitle>
                    <CardDescription>
                      {stats.completedTasks}/{stats.totalTasks} tasks completed
                      <Progress value={adherenceRate} className="mt-2 h-2" />
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="space-y-3">
                        {scheduleItems.length === 0 ? (
                          <p className="text-slate-500 text-center py-8">No schedule items found.</p>
                        ) : (
                          scheduleItems.map((item) => (
                            <div 
                              key={item.id}
                              className={`flex items-start gap-3 p-3 rounded-lg border ${
                                item.status === 'completed' ? 'bg-emerald-50/50 border-emerald-200' :
                                item.status === 'skipped' ? 'bg-amber-50/50 border-amber-200' :
                                'bg-white border-slate-200'
                              }`}
                              data-testid={`schedule-item-${item.id}`}
                            >
                              {getStatusIcon(item.status)}
                              <div className="flex-1">
                                <div className="flex justify-between items-start">
                                  <p className={`font-medium ${item.status !== 'pending' ? 'text-slate-500' : 'text-slate-900'}`}>
                                    {item.title}
                                  </p>
                                  <span className="text-xs text-slate-400">
                                    {format(new Date(item.date), 'MMM d')} {item.time && `at ${item.time}`}
                                  </span>
                                </div>
                                {item.dosage && (
                                  <p className="text-sm text-slate-500">{item.dosage}</p>
                                )}
                              </div>
                              <Badge variant={item.status === 'completed' ? 'default' : item.status === 'skipped' ? 'secondary' : 'outline'}>
                                {item.status}
                              </Badge>
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="symptoms">
                <Card className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-base">Symptom Logs</CardTitle>
                    <CardDescription>Patient-reported symptoms and wellbeing</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="space-y-4">
                        {symptomLogs.length === 0 ? (
                          <p className="text-slate-500 text-center py-8">{t('nurse.noSymptomLogs')}</p>
                        ) : (
                          symptomLogs.map((log) => (
                            <div 
                              key={log.id}
                              className="p-4 rounded-lg border border-slate-200 bg-white"
                              data-testid={`symptom-log-${log.id}`}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                  <div className={`px-2 py-1 rounded text-sm font-medium ${
                                    (log.wellbeingScore || 5) >= 7 ? 'bg-emerald-100 text-emerald-700' :
                                    (log.wellbeingScore || 5) >= 4 ? 'bg-amber-100 text-amber-700' :
                                    'bg-red-100 text-red-700'
                                  }`}>
                                    {t('nurse.wellbeing')}: {log.wellbeingScore}/10
                                  </div>
                                </div>
                                <span className="text-xs text-slate-400">
                                  {format(new Date(log.loggedAt!), 'MMM d, yyyy h:mm a')}
                                </span>
                              </div>
                              {(() => {
                                const symptoms = log.symptoms as string[] | null;
                                if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1 mb-2">
                                    {symptoms.map((symptom, i) => (
                                      <Badge key={i} variant="secondary" className="text-xs">
                                        {symptom}
                                      </Badge>
                                    ))}
                                  </div>
                                );
                              })()}
                              {log.notes && (
                                <p className="text-sm text-slate-600 mt-2 italic">"{log.notes}"</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history">
                <Card className="bg-white">
                  <CardHeader>
                    <CardTitle className="text-base">Activity History</CardTitle>
                    <CardDescription>Timeline of patient actions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-500 text-center py-8">Coming soon...</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          <div className="space-y-6">
            <Card className="bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  {t('common.messages')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[250px] pr-4 mb-4">
                  <div className="space-y-3">
                    {messages.length === 0 ? (
                      <p className="text-slate-500 text-center py-4 text-sm">No messages yet.</p>
                    ) : (
                      messages.map((msg) => {
                        const isFromNurse = msg.senderId === user?.id;
                        return (
                          <div 
                            key={msg.id}
                            className={`p-3 rounded-lg ${
                              isFromNurse 
                                ? 'bg-primary/10 ml-6' 
                                : 'bg-slate-100 mr-6'
                            }`}
                            data-testid={`message-${msg.id}`}
                          >
                            <p className="text-sm">{msg.text}</p>
                            <p className="text-xs text-slate-400 mt-1">
                              {format(new Date(msg.sentAt!), 'h:mm a')}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>

                {scripts && scripts.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-slate-500 mb-2">Quick responses:</p>
                    <div className="flex flex-wrap gap-1">
                      {scripts.slice(0, 3).map((script) => (
                        <Badge 
                          key={script.id}
                          variant="outline" 
                          className="cursor-pointer hover:bg-primary/10"
                          onClick={() => insertCannedResponse(script.text)}
                        >
                          {script.title}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Textarea 
                    placeholder={t('nurse.typeMessage')}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="min-h-[60px]"
                    data-testid="input-message"
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  <Button 
                    variant="outline"
                    className="gap-2"
                    onClick={handleTranslateMessage}
                    disabled={!messageText.trim() || isTranslating}
                    data-testid="button-translate-message"
                  >
                    {isTranslating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                    {isTranslating ? t('nurse.translating') : t('nurse.translateToSpanish')}
                  </Button>
                  <Button 
                    className="flex-1 gap-2"
                    onClick={handleSendMessage}
                    disabled={!messageText.trim() || createMessage.isPending}
                    data-testid="button-send-message"
                  >
                    {createMessage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {t('nurse.send')}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start" data-testid="button-adjust-protocol">
                  Adjust Protocol
                </Button>
                <Button variant="outline" className="w-full justify-start" data-testid="button-schedule-appointment">
                  Schedule Appointment
                </Button>
                <Button variant="outline" className="w-full justify-start text-amber-600 hover:text-amber-700" data-testid="button-escalate">
                  Escalate to Provider
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
