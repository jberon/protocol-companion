import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  Search, ChevronLeft, Plus, Phone, Mail, Calendar,
  MoreVertical, Filter
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DUMMY_PATIENTS = [
  { id: '1', name: 'Emily Johnson', email: 'emily.johnson@email.com', phone: '(555) 123-4567', dob: '1988-03-15', status: 'active', protocol: 'Standard Antagonist', cycleDay: 5 },
  { id: '2', name: 'Sarah Williams', email: 'sarah.w@email.com', phone: '(555) 234-5678', dob: '1990-07-22', status: 'active', protocol: 'Long Protocol', cycleDay: 8 },
  { id: '3', name: 'Lisa Martinez', email: 'lisa.m@email.com', phone: '(555) 345-6789', dob: '1985-11-30', status: 'on_hold', protocol: 'Mini IVF', cycleDay: null },
  { id: '4', name: 'Jennifer Brown', email: 'jen.brown@email.com', phone: '(555) 456-7890', dob: '1992-01-08', status: 'completed', protocol: 'Egg Freezing', cycleDay: null },
  { id: '5', name: 'Michelle Davis', email: 'michelle.d@email.com', phone: '(555) 567-8901', dob: '1987-09-12', status: 'active', protocol: 'Standard Antagonist', cycleDay: 3 },
  { id: '6', name: 'Amanda Wilson', email: 'amanda.w@email.com', phone: '(555) 678-9012', dob: '1991-05-25', status: 'active', protocol: 'Natural Cycle', cycleDay: 12 },
];

export default function NursePatients() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredPatients = DUMMY_PATIENTS.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         p.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Active</Badge>;
      case 'on_hold':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">On Hold</Badge>;
      case 'completed':
        return <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/nurse')} data-testid="button-back">
              <ChevronLeft className="h-5 w-5 text-slate-500" />
            </Button>
            <div>
              <h1 className="font-bold text-slate-900 leading-none text-base sm:text-lg">{t('nurse.patients')}</h1>
              <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">Manage all patient records</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Button size="sm" className="gap-1 sm:gap-2" data-testid="button-add-patient">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Patient</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-3 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search patients..." 
              className="pl-10 bg-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 w-full sm:w-auto">
                <Filter className="h-4 w-4" /> 
                {statusFilter === 'all' ? 'All Status' : statusFilter}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setStatusFilter('all')}>All Status</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('active')}>Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('on_hold')}>On Hold</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('completed')}>Completed</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Card View */}
        <div className="block lg:hidden space-y-3">
          {filteredPatients.map((patient) => (
            <Card key={patient.id} className="bg-white" data-testid={`card-patient-${patient.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {patient.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-medium text-slate-900">{patient.name}</h3>
                      <p className="text-sm text-slate-500">{patient.protocol}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setLocation(`/nurse/patient/${patient.id}`)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>Send Message</DropdownMenuItem>
                      <DropdownMenuItem>Edit Patient</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <div className="space-y-1.5 mb-3 text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="h-3.5 w-3.5 flex-shrink-0" /> 
                    <span className="truncate">{patient.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Phone className="h-3.5 w-3.5 flex-shrink-0" /> {patient.phone}
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Calendar className="h-3.5 w-3.5 flex-shrink-0" /> {patient.dob}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(patient.status)}
                    {patient.cycleDay && (
                      <Badge variant="outline" className="font-mono text-xs">
                        Day {patient.cycleDay}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Desktop Table View */}
        <Card className="bg-white hidden lg:block">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Patient Registry</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Date of Birth</TableHead>
                  <TableHead>Protocol</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow key={patient.id} className="group" data-testid={`row-patient-${patient.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {patient.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-slate-900">{patient.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Mail className="h-3.5 w-3.5" /> {patient.email}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Phone className="h-3.5 w-3.5" /> {patient.phone}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="h-3.5 w-3.5" /> {patient.dob}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <span className="text-sm text-slate-700">{patient.protocol}</span>
                        {patient.cycleDay && (
                          <Badge variant="outline" className="ml-2 font-mono text-xs">
                            Day {patient.cycleDay}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(patient.status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setLocation(`/nurse/patient/${patient.id}`)}>
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem>Send Message</DropdownMenuItem>
                          <DropdownMenuItem>Edit Patient</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
