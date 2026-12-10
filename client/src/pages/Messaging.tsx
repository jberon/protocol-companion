import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  Search, Bell, Send, Paperclip, MoreVertical, 
  Phone, Video, Check, CheckCheck, Clock, 
  ChevronLeft, User, FileText, Zap, Sparkles, Calendar
} from 'lucide-react';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MOCK_PATIENTS } from "@/lib/mockData";
import { format, subMinutes, subHours, subDays } from 'date-fns';

// Mock Conversations
const MOCK_THREADS = [
  {
    id: '1',
    patientId: 'pt1',
    patientName: 'Emma Thompson',
    lastMessage: 'I think I might be running low on Gonal-F...',
    timestamp: subMinutes(new Date(), 15),
    unread: 2,
    status: 'urgent',
    avatar: 'ET'
  },
  {
    id: '2',
    patientId: 'pt2',
    patientName: 'Olivia Martinez',
    lastMessage: 'Appointment confirmed for Tuesday.',
    timestamp: subHours(new Date(), 4),
    unread: 0,
    status: 'active',
    avatar: 'OM'
  },
  {
    id: '3',
    patientId: 'pt3',
    patientName: 'Sophia Williams',
    lastMessage: 'Thanks for the update!',
    timestamp: subDays(new Date(), 1),
    unread: 0,
    status: 'completed',
    avatar: 'SW'
  }
];

const MOCK_MESSAGES = [
  {
    id: 'm1',
    sender: 'patient',
    text: 'Hi Nurse Jessica, I have a quick question about my medication.',
    timestamp: subHours(new Date(), 24),
  },
  {
    id: 'm2',
    sender: 'nurse',
    text: 'Hi Emma, happy to help! What\'s on your mind?',
    timestamp: subHours(new Date(), 23),
  },
  {
    id: 'm3',
    sender: 'patient',
    text: 'I noticed some redness at the injection site for the Menopur. Is that normal?',
    timestamp: subHours(new Date(), 22),
  },
  {
    id: 'm4',
    sender: 'nurse',
    text: 'A little redness is common, but let\'s keep an eye on it. Is it itchy or warm to the touch?',
    timestamp: subHours(new Date(), 22),
  },
  {
    id: 'm5',
    sender: 'patient',
    text: 'No itching, just a small red spot.',
    timestamp: subHours(new Date(), 21),
  },
  {
    id: 'm6',
    sender: 'patient',
    text: 'Also, I think I might be running low on Gonal-F. I have maybe 2 doses left?',
    timestamp: subMinutes(new Date(), 15),
  }
];

const CANNED_RESPONSES = [
  { title: 'Injection Site Reaction', text: 'Mild redness and irritation at the injection site is common. You can apply a cold compress for 10 minutes. If it becomes hot, swollen, or painful, please let us know immediately.' },
  { title: 'Refill Confirmation', text: 'I\'ve sent a refill request to your pharmacy. They should have it ready within 24 hours. Please call them to confirm pickup.' },
  { title: 'Appointment Reminder', text: 'Just a reminder to bring your ID and insurance card to your upcoming appointment. Please arrive 15 minutes early.' },
];

export default function Messaging() {
  const { t } = useTranslation();
  const [activeThread, setActiveThread] = useState(MOCK_THREADS[0]);
  const [location, setLocation] = useLocation();
  const isNurse = location.includes('nurse');

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Sidebar / Thread List */}
      <div className="w-80 border-r border-slate-200 flex flex-col h-full bg-slate-50/50">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setLocation(isNurse ? '/nurse' : '/patient')}>
                <ChevronLeft className="h-5 w-5 text-slate-500" />
              </Button>
              <h1 className="font-bold text-slate-900 text-lg">{t('common.messages')}</h1>
            </div>
            <LanguageSwitcher />
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input placeholder="Search messages..." className="pl-9 bg-white" />
          </div>
        </div>
        
        <Tabs defaultValue="all" className="flex-1 flex flex-col">
          <div className="px-4 pt-2">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
              <TabsTrigger value="urgent">Urgent</TabsTrigger>
            </TabsList>
          </div>
          
          <ScrollArea className="flex-1 mt-2">
            <div className="flex flex-col">
              {MOCK_THREADS.map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => setActiveThread(thread)}
                  className={`flex items-start gap-3 p-4 text-left border-b border-slate-100 transition-colors hover:bg-slate-100
                    ${activeThread.id === thread.id ? 'bg-white border-l-4 border-l-primary shadow-xs' : 'border-l-4 border-l-transparent'}`}
                >
                  <div className="relative">
                    <Avatar>
                      <AvatarFallback className={thread.status === 'urgent' ? 'bg-red-100 text-red-600' : 'bg-primary/10 text-primary'}>
                        {thread.avatar}
                      </AvatarFallback>
                    </Avatar>
                    {thread.status === 'active' && <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className={`font-semibold truncate ${thread.unread > 0 ? 'text-slate-900' : 'text-slate-600'}`}>
                        {thread.patientName}
                      </span>
                      <span className="text-xs text-slate-400 whitespace-nowrap ml-2">
                        {format(thread.timestamp, 'h:mm a')}
                      </span>
                    </div>
                    <p className={`text-sm truncate ${thread.unread > 0 ? 'text-slate-800 font-medium' : 'text-slate-500'}`}>
                      {thread.lastMessage}
                    </p>
                  </div>
                  {thread.unread > 0 && (
                    <Badge className="ml-2 bg-primary h-5 w-5 p-0 flex items-center justify-center rounded-full">
                      {thread.unread}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </Tabs>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-slate-50/30">
        {/* Chat Header */}
        <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary/10 text-primary font-medium">{activeThread.avatar}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-bold text-slate-900">{activeThread.patientName}</h2>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="flex items-center gap-1 text-emerald-600 font-medium">
                  <Clock className="h-3 w-3" /> Usually replies in 1h
                </span>
                <span>•</span>
                <span>Standard Antagonist v2.1</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-slate-500">
              <Phone className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="text-slate-500">
              <Video className="h-5 w-5" />
            </Button>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <Button variant="ghost" size="icon" className="text-slate-500">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </div>
        </header>

        {/* Messages List */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center justify-center">
              <span className="text-xs font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                Today, {format(new Date(), 'MMMM do')}
              </span>
            </div>
            
            {MOCK_MESSAGES.map((msg) => {
              const isMe = msg.sender === (isNurse ? 'nurse' : 'patient');
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex max-w-[80%] gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                    {!isMe && (
                      <Avatar className="h-8 w-8 mt-1">
                        <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
                          {activeThread.avatar}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div>
                      <div
                        className={`p-4 rounded-2xl shadow-xs text-sm leading-relaxed
                          ${isMe 
                            ? 'bg-primary text-white rounded-tr-none' 
                            : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none'}`}
                      >
                        {msg.text}
                      </div>
                      <div className={`flex items-center gap-1 mt-1 text-[10px] text-slate-400 ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <span>{format(msg.timestamp, 'h:mm a')}</span>
                        {isMe && <CheckCheck className="h-3 w-3" />}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200">
          <div className="max-w-3xl mx-auto space-y-3">
             {/* Quick Actions / Scripts */}
             <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
               <Popover>
                 <PopoverTrigger asChild>
                   <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/20 bg-primary/5 hover:bg-primary/10">
                     <Sparkles className="h-3.5 w-3.5" /> AI Drafts & Scripts
                   </Button>
                 </PopoverTrigger>
                 <PopoverContent className="w-80 p-0" align="start">
                   <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                     <h4 className="font-medium text-sm text-slate-900">Canned Responses</h4>
                   </div>
                   <ScrollArea className="h-64">
                     <div className="p-2 space-y-1">
                       {CANNED_RESPONSES.map((response, i) => (
                         <button 
                           key={i}
                           className="w-full text-left p-3 rounded-md hover:bg-slate-50 transition-colors group"
                         >
                           <p className="font-medium text-sm text-slate-900 group-hover:text-primary mb-1">{response.title}</p>
                           <p className="text-xs text-slate-500 line-clamp-2">{response.text}</p>
                         </button>
                       ))}
                     </div>
                   </ScrollArea>
                 </PopoverContent>
               </Popover>
               <Button variant="outline" size="sm" className="gap-2 text-slate-600">
                 <FileText className="h-3.5 w-3.5" /> Request Vitals
               </Button>
               <Button variant="outline" size="sm" className="gap-2 text-slate-600">
                 <Calendar className="h-3.5 w-3.5" /> Schedule Appt
               </Button>
             </div>

             <div className="relative flex items-end gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
               <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-slate-600">
                 <Paperclip className="h-5 w-5" />
               </Button>
               <Textarea 
                 placeholder="Type your message..." 
                 className="min-h-[40px] max-h-[120px] resize-none border-none bg-transparent focus-visible:ring-0 p-2 shadow-none"
               />
               <Button size="icon" className="h-9 w-9 shrink-0 bg-primary hover:bg-primary/90 shadow-sm mb-0.5">
                 <Send className="h-4 w-4" />
               </Button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
