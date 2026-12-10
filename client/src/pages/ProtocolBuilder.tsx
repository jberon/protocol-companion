import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  ChevronLeft, Save, Plus, GripVertical, Trash2, 
  Calendar, Pill, FileText, AlertCircle, Clock, 
  Settings, Check, LayoutTemplate, AlertTriangle
} from 'lucide-react';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from 'framer-motion';

// Mock types for the builder
type ProtocolItem = {
  id: string;
  day: number;
  type: 'medication' | 'appointment' | 'instruction';
  title: string;
  description: string;
  time?: string;
  dosage?: string;
};

export default function ProtocolBuilder() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [activeDay, setActiveDay] = useState<number>(1);
  const [items, setItems] = useState<ProtocolItem[]>([
    { id: '1', day: 1, type: 'medication', title: 'Gonal-F', dosage: '150 IU', description: 'Inject subcutaneously in the evening.', time: '20:00' },
    { id: '2', day: 1, type: 'medication', title: 'Menopur', dosage: '75 IU', description: 'Mix with 1mL saline and inject.', time: '08:00' },
    { id: '3', day: 3, type: 'appointment', title: 'Ultrasound & Bloodwork', description: 'Follicle scan and E2 levels.', time: '07:30' },
    { id: '4', day: 5, type: 'medication', title: 'Cetrotide', dosage: '0.25 mg', description: 'Start antagonist injection.', time: '08:00' },
  ]);

  const [newItemType, setNewItemType] = useState<'medication' | 'appointment' | 'instruction'>('medication');

  const handleAddItem = () => {
    const newItem: ProtocolItem = {
      id: Math.random().toString(36).substr(2, 9),
      day: activeDay,
      type: newItemType,
      title: newItemType === 'medication' ? 'New Medication' : newItemType === 'appointment' ? 'Clinic Visit' : 'Patient Instruction',
      description: 'Click to edit details...',
      time: '08:00',
    };
    setItems([...items, newItem]);
  };

  const handleDeleteItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const currentDayItems = items.filter(i => i.day === activeDay);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/admin')}>
              <ChevronLeft className="h-5 w-5 text-slate-500" />
            </Button>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-slate-900 leading-none text-lg">Standard Antagonist</h1>
                <Badge variant="outline" className="text-xs font-normal bg-slate-100 text-slate-600 border-slate-200">Draft v2.2</Badge>
              </div>
              <span className="text-xs text-slate-500 mt-1">Last saved 2 minutes ago</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button variant="ghost" className="hidden md:flex gap-2 text-slate-600">
              <Settings className="h-4 w-4" /> {t('common.settings')}
            </Button>
            <div className="h-6 w-px bg-slate-200 hidden md:block" />
            <Button variant="outline" className="gap-2">
              <FileText className="h-4 w-4" /> Preview
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2">
              <Save className="h-4 w-4" /> Publish Version
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Sidebar: Timeline Navigation */}
        <Card className="lg:col-span-3 h-[calc(100vh-8rem)] sticky top-24 flex flex-col border-slate-200 shadow-sm">
          <CardHeader className="pb-4 border-b border-slate-100 bg-slate-50/50">
            <CardTitle className="text-sm font-bold uppercase text-slate-500 tracking-wider">Cycle Timeline</CardTitle>
          </CardHeader>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {Array.from({ length: 14 }).map((_, i) => {
                const dayNum = i + 1;
                const count = items.filter(item => item.day === dayNum).length;
                return (
                  <button
                    key={dayNum}
                    onClick={() => setActiveDay(dayNum)}
                    className={`w-full flex items-center justify-between p-3 rounded-md text-sm transition-all
                      ${activeDay === dayNum 
                        ? 'bg-primary/10 text-primary font-semibold ring-1 ring-primary/20' 
                        : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs
                        ${activeDay === dayNum ? 'bg-primary text-white' : 'bg-slate-200 text-slate-500'}`}>
                        {dayNum}
                      </span>
                      Day {dayNum}
                    </span>
                    {count > 0 && (
                      <Badge variant="secondary" className="h-5 px-1.5 min-w-[1.25rem] bg-white border border-slate-200 text-slate-500">
                        {count}
                      </Badge>
                    )}
                  </button>
                );
              })}
              <Button variant="ghost" className="w-full justify-start gap-2 text-slate-400 hover:text-primary mt-2">
                <Plus className="h-4 w-4" /> Add Day
              </Button>
            </div>
          </ScrollArea>
        </Card>

        {/* Center: Canvas / Editor */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Day {activeDay} Configuration</h2>
              <p className="text-sm text-slate-500">Manage medications, appointments, and instructions.</p>
            </div>
            <div className="flex gap-2">
              <Select value={newItemType} onValueChange={(v: any) => setNewItemType(v)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="medication">Medication</SelectItem>
                  <SelectItem value="appointment">Appointment</SelectItem>
                  <SelectItem value="instruction">Instruction</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleAddItem} className="gap-2">
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {currentDayItems.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-slate-400"
                >
                  <LayoutTemplate className="h-10 w-10 mb-3 opacity-50" />
                  <p className="font-medium">No items scheduled for Day {activeDay}</p>
                  <p className="text-sm">Add a medication or appointment to get started.</p>
                </motion.div>
              ) : (
                currentDayItems.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group"
                  >
                    <Card className="border-slate-200 shadow-xs hover:shadow-md transition-all group-hover:border-primary/30">
                      <CardContent className="p-4 flex gap-4">
                        <div className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 flex items-center">
                          <GripVertical className="h-5 w-5" />
                        </div>
                        
                        <div className={`p-3 rounded-lg shrink-0 h-fit
                          ${item.type === 'medication' ? 'bg-blue-50 text-blue-600' : 
                            item.type === 'appointment' ? 'bg-purple-50 text-purple-600' : 'bg-orange-50 text-orange-600'}`}>
                          {item.type === 'medication' ? <Pill className="h-5 w-5" /> : 
                           item.type === 'appointment' ? <Calendar className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                        </div>

                        <div className="flex-1 space-y-3">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <Input 
                                defaultValue={item.title} 
                                className="font-bold text-slate-900 border-transparent hover:border-slate-200 focus:border-primary p-0 h-auto rounded-sm px-1 -ml-1 text-base w-full max-w-[200px]" 
                              />
                              {item.type === 'medication' && (
                                <Input 
                                  defaultValue={item.dosage} 
                                  className="text-sm text-slate-500 border-transparent hover:border-slate-200 focus:border-primary p-0 h-auto rounded-sm px-1 -ml-1 w-full max-w-[150px]"
                                  placeholder="Dosage (e.g., 150 IU)"
                                />
                              )}
                            </div>
                            <Button variant="ghost" size="icon" className="text-slate-300 hover:text-red-500 hover:bg-red-50" onClick={() => handleDeleteItem(item.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          <Textarea 
                            defaultValue={item.description}
                            className="text-sm text-slate-600 min-h-[60px] resize-none bg-slate-50/50 border-transparent focus:bg-white focus:border-primary"
                          />

                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                              <Clock className="h-4 w-4" />
                              <Input 
                                defaultValue={item.time} 
                                className="w-20 h-7 text-xs border-slate-200" 
                                type="time"
                              />
                            </div>
                            {item.type === 'medication' && (
                               <div className="flex items-center gap-2 text-sm text-slate-500">
                                 <Switch id={`critical-${item.id}`} />
                                 <Label htmlFor={`critical-${item.id}`} className="text-xs font-normal">Critical Time</Label>
                               </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Sidebar: Properties / Toolbox */}
        <div className="lg:col-span-3 space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-50">
               <CardTitle className="text-sm font-bold text-slate-900">Protocol Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
               <div className="space-y-2">
                 <Label className="text-xs text-slate-500 uppercase font-semibold">Protocol Name</Label>
                 <Input defaultValue="Standard Antagonist" />
               </div>
               
               <div className="space-y-2">
                 <Label className="text-xs text-slate-500 uppercase font-semibold">Treatment Type</Label>
                 <Select defaultValue="ivf">
                   <SelectTrigger>
                     <SelectValue placeholder="Select type" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="ivf">IVF</SelectItem>
                     <SelectItem value="egg-freezing">Egg Freezing</SelectItem>
                     <SelectItem value="iui">IUI</SelectItem>
                   </SelectContent>
                 </Select>
               </div>

               <div className="space-y-2">
                 <Label className="text-xs text-slate-500 uppercase font-semibold">Description</Label>
                 <Textarea 
                   className="min-h-[80px] text-sm" 
                   defaultValue="Standard GnRH antagonist protocol starting with FSH stimulation on day 2 or 3 of cycle."
                 />
               </div>
            </CardContent>
          </Card>
          
          <Card className="bg-blue-50/50 border-blue-100 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-blue-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" /> Validation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-start gap-2 text-sm text-blue-700">
                  <Check className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                  <span>Valid start configuration</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-blue-700">
                  <Check className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                  <span>Trigger shot logic defined</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-orange-600 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Missing post-retrieval instructions</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
