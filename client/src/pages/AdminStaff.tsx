import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  ChevronLeft, Plus, Mail, Phone, Shield, Stethoscope,
  MoreVertical, Search
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DUMMY_STAFF = [
  { id: '1', name: 'Dr. Sarah Chen', email: 'sarah.chen@clinic.com', phone: '(555) 111-2222', role: 'admin', department: 'Administration', status: 'active', joinDate: '2022-01-15' },
  { id: '2', name: 'Jessica Martinez', email: 'jessica.m@clinic.com', phone: '(555) 222-3333', role: 'nurse', department: 'Patient Care', status: 'active', joinDate: '2022-03-20' },
  { id: '3', name: 'Emily Thompson', email: 'emily.t@clinic.com', phone: '(555) 333-4444', role: 'nurse', department: 'Patient Care', status: 'active', joinDate: '2022-06-10' },
  { id: '4', name: 'Dr. Michael Roberts', email: 'michael.r@clinic.com', phone: '(555) 444-5555', role: 'admin', department: 'Clinical Director', status: 'active', joinDate: '2021-08-05' },
  { id: '5', name: 'Amanda Wilson', email: 'amanda.w@clinic.com', phone: '(555) 555-6666', role: 'nurse', department: 'Lab Services', status: 'on_leave', joinDate: '2023-01-12' },
  { id: '6', name: 'Rachel Kim', email: 'rachel.k@clinic.com', phone: '(555) 666-7777', role: 'nurse', department: 'Patient Care', status: 'active', joinDate: '2023-04-18' },
];

export default function AdminStaff() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStaff = DUMMY_STAFF.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    if (role === 'admin') {
      return (
        <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 gap-1">
          <Shield className="h-3 w-3" /> Admin
        </Badge>
      );
    }
    return (
      <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 gap-1">
        <Stethoscope className="h-3 w-3" /> Nurse
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Active</Badge>;
    }
    return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">On Leave</Badge>;
  };

  const stats = {
    total: DUMMY_STAFF.length,
    admins: DUMMY_STAFF.filter(s => s.role === 'admin').length,
    nurses: DUMMY_STAFF.filter(s => s.role === 'nurse').length,
    active: DUMMY_STAFF.filter(s => s.status === 'active').length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/admin')} data-testid="button-back">
              <ChevronLeft className="h-5 w-5 text-slate-500" />
            </Button>
            <div>
              <h1 className="font-bold text-slate-900 leading-none text-base sm:text-lg">Staff Management</h1>
              <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">Manage clinic staff and roles</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Button size="sm" className="gap-1 sm:gap-2" data-testid="button-add-staff">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Staff</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-slate-500">Total Staff</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900">{stats.total}</p>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-slate-500">Administrators</p>
              <p className="text-xl sm:text-2xl font-bold text-purple-600">{stats.admins}</p>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-slate-500">Nurses</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-600">{stats.nurses}</p>
            </CardContent>
          </Card>
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-slate-500">Active</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-600">{stats.active}</p>
            </CardContent>
          </Card>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search staff..." 
            className="pl-10 bg-white max-w-full sm:max-w-md"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredStaff.map((staff) => (
            <Card key={staff.id} className="bg-white hover:shadow-md transition-shadow" data-testid={`card-staff-${staff.id}`}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between mb-3 sm:mb-4">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <Avatar className="h-10 w-10 sm:h-12 sm:w-12">
                      <AvatarFallback className={`text-sm ${staff.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {staff.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 text-sm sm:text-base truncate">{staff.name}</h3>
                      <p className="text-xs sm:text-sm text-slate-500 truncate">{staff.department}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>View Profile</DropdownMenuItem>
                      <DropdownMenuItem>Edit Details</DropdownMenuItem>
                      <DropdownMenuItem>Manage Permissions</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <div className="space-y-1.5 sm:space-y-2 mb-3 sm:mb-4">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 flex-shrink-0" /> 
                    <span className="truncate">{staff.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 flex-shrink-0" /> {staff.phone}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {getRoleBadge(staff.role)}
                    {getStatusBadge(staff.status)}
                  </div>
                  <span className="text-xs text-slate-400">Since {staff.joinDate}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
