import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  ChevronLeft, Plus, Trash2, AlertTriangle, 
  Zap, Activity, Thermometer, Loader2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { motion, AnimatePresence } from 'framer-motion';
import { useEscalationRules } from '@/lib/queries';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import type { EscalationRule } from '@shared/schema';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export default function RiskRules() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const { data: rules = [], isLoading } = useEscalationRules();
  const [isEditing, setIsEditing] = useState(false);
  const [newRule, setNewRule] = useState({
    name: '',
    trigger: 'symptom_log',
    condition: '',
    action: 'flag_risk' as const,
    severity: 'medium',
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: (data: typeof newRule) => api.escalationRules.create({
      name: data.name,
      trigger: data.trigger,
      condition: data.condition,
      action: data.action,
      severity: data.severity,
      isActive: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalation-rules'] });
      setIsEditing(false);
      setNewRule({ name: '', trigger: 'symptom_log', condition: '', action: 'flag_risk', severity: 'medium' });
      toast({ title: 'Rule created', description: 'The escalation rule has been saved.' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EscalationRule> }) => 
      api.escalationRules.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalation-rules'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.escalationRules.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalation-rules'] });
      toast({ title: 'Rule deleted', description: 'The escalation rule has been removed.' });
    },
  });

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const toggleRule = (rule: EscalationRule) => {
    updateMutation.mutate({ id: rule.id, data: { isActive: !rule.isActive } });
  };

  const handleSave = () => {
    if (!newRule.name.trim() || !newRule.condition.trim()) {
      toast({ title: 'Missing fields', description: 'Please fill in all required fields.', variant: 'destructive' });
      return;
    }
    createMutation.mutate(newRule);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/admin')} data-testid="button-back">
              <ChevronLeft className="h-5 w-5 text-slate-500" />
            </Button>
            <div>
              <h1 className="font-bold text-slate-900 leading-none text-lg">{t('admin.escalationRules')}</h1>
              <p className="text-xs text-slate-500 mt-1">{t('admin.configureRules')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button className="bg-primary hover:bg-primary/90 gap-2" onClick={() => setIsEditing(true)} data-testid="button-new-rule">
              <Plus className="h-4 w-4" /> {t('admin.newRule')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {rules.length === 0 && !isEditing ? (
            <Card className="border-dashed border-2 border-slate-200">
              <CardContent className="py-12 text-center text-slate-500">
                <AlertTriangle className="h-10 w-10 mx-auto mb-4 text-slate-300" />
                <p className="font-medium">{t('admin.noRules')}</p>
                <p className="text-sm">{t('admin.createFirstRule')}</p>
              </CardContent>
            </Card>
          ) : (
            <AnimatePresence>
              {rules.map((rule) => (
                <motion.div
                  key={rule.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  data-testid={`card-rule-${rule.id}`}
                >
                  <Card className={`border-l-4 shadow-sm hover:shadow-md transition-shadow
                    ${rule.isActive ? 
                      (rule.severity === 'high' ? 'border-l-red-500' : 
                       rule.severity === 'medium' ? 'border-l-orange-500' : 'border-l-blue-500') 
                      : 'border-l-slate-300 bg-slate-50/50'}`}>
                    <CardContent className="p-5 flex items-start gap-4">
                      <div className={`p-2 rounded-full shrink-0 mt-1
                        ${rule.trigger === 'symptom_log' ? 'bg-orange-100 text-orange-600' : 
                          rule.trigger === 'missed_medication' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'}`}>
                        {rule.trigger === 'symptom_log' ? <Thermometer className="h-5 w-5" /> : 
                         rule.trigger === 'missed_medication' ? <AlertTriangle className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className={`font-bold text-lg ${rule.isActive ? 'text-slate-900' : 'text-slate-500'}`}>{rule.name}</h3>
                          <Switch 
                            checked={rule.isActive} 
                            onCheckedChange={() => toggleRule(rule)} 
                            data-testid={`switch-rule-${rule.id}`}
                          />
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <Badge variant="outline" className="bg-slate-50 font-mono text-xs border-slate-200 text-slate-600">
                            IF {rule.trigger.replace('_', ' ')}
                          </Badge>
                          <Badge variant="outline" className="bg-slate-50 font-mono text-xs border-slate-200 text-slate-600">
                            {rule.condition}
                          </Badge>
                          <Badge className={`
                            ${rule.action === 'flag_risk' ? 'bg-red-100 text-red-700 hover:bg-red-100 border-red-200' : 
                              rule.action === 'notify_nurse' ? 'bg-orange-100 text-orange-700 hover:bg-orange-100 border-orange-200' : 
                              'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200'}
                          `}>
                            THEN {rule.action.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>

                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-slate-300 hover:text-red-500 -mr-2" 
                        onClick={() => handleDelete(rule.id)}
                        data-testid={`button-delete-rule-${rule.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        <div className="space-y-6">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-primary flex items-center gap-2">
                <Zap className="h-4 w-4" /> {t('admin.logicEngineActive')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">
                {t('admin.rulesDescription')}
              </p>
            </CardContent>
          </Card>

          {isEditing && (
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
               <Card className="border-2 border-primary shadow-lg">
                 <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                   <CardTitle className="text-base font-bold">{t('admin.newRule')}</CardTitle>
                 </CardHeader>
                 <CardContent className="space-y-4 pt-4">
                   <div className="space-y-2">
                     <Label>{t('admin.ruleName')}</Label>
                     <Input 
                       placeholder="e.g., High Pain Alert" 
                       autoFocus 
                       value={newRule.name}
                       onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                       data-testid="input-rule-name"
                     />
                   </div>
                   
                   <div className="space-y-2">
                     <Label>{t('admin.trigger')}</Label>
                     <Select value={newRule.trigger} onValueChange={(v) => setNewRule({ ...newRule, trigger: v })}>
                       <SelectTrigger data-testid="select-trigger">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="symptom_log">{t('admin.symptomLogged')}</SelectItem>
                         <SelectItem value="missed_medication">{t('admin.missedMedication')}</SelectItem>
                         <SelectItem value="no_activity">{t('admin.patientInactivity')}</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>

                   <div className="space-y-2">
                     <Label>{t('admin.condition')}</Label>
                     <Input 
                       placeholder="e.g., Pain > 7 OR Nausea = true" 
                       value={newRule.condition}
                       onChange={(e) => setNewRule({ ...newRule, condition: e.target.value })}
                       data-testid="input-condition"
                     />
                   </div>

                   <div className="space-y-2">
                     <Label>{t('admin.severity')}</Label>
                     <Select value={newRule.severity} onValueChange={(v) => setNewRule({ ...newRule, severity: v })}>
                       <SelectTrigger data-testid="select-severity">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="low">{t('admin.low')}</SelectItem>
                         <SelectItem value="medium">{t('admin.medium')}</SelectItem>
                         <SelectItem value="high">{t('admin.high')}</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>

                   <Separator />

                   <div className="space-y-2">
                     <Label>{t('admin.action')}</Label>
                     <Select value={newRule.action} onValueChange={(v: any) => setNewRule({ ...newRule, action: v })}>
                       <SelectTrigger data-testid="select-action">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="flag_risk">{t('admin.flagHighRisk')}</SelectItem>
                         <SelectItem value="notify_nurse">{t('admin.notifyNurse')}</SelectItem>
                         <SelectItem value="send_message">{t('admin.autoMessage')}</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>

                   <div className="pt-2 flex gap-2">
                     <Button 
                       className="w-full bg-primary" 
                       onClick={handleSave}
                       disabled={createMutation.isPending}
                       data-testid="button-save-rule"
                     >
                       {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('admin.saveRule')}
                     </Button>
                     <Button variant="outline" className="w-full" onClick={() => setIsEditing(false)} data-testid="button-cancel">
                       {t('common.cancel')}
                     </Button>
                   </div>
                 </CardContent>
               </Card>
             </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
