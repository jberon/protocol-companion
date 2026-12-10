import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { 
  ChevronLeft, Download, Calendar, TrendingUp, TrendingDown,
  Users, Activity, CheckCircle, AlertTriangle, BarChart3
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MONTHLY_STATS = [
  { month: 'Jan', cycles: 24, completionRate: 87 },
  { month: 'Feb', cycles: 28, completionRate: 89 },
  { month: 'Mar', cycles: 32, completionRate: 91 },
  { month: 'Apr', cycles: 29, completionRate: 88 },
  { month: 'May', cycles: 35, completionRate: 92 },
  { month: 'Jun', cycles: 31, completionRate: 90 },
];

const PROTOCOL_STATS = [
  { name: 'Standard Antagonist', count: 45, percentage: 38 },
  { name: 'Long Protocol', count: 32, percentage: 27 },
  { name: 'Mini IVF', count: 24, percentage: 20 },
  { name: 'Natural Cycle', count: 18, percentage: 15 },
];

const RECENT_ALERTS = [
  { id: 1, type: 'high_risk', message: '3 patients flagged as high risk', time: '2 hours ago' },
  { id: 2, type: 'missed_med', message: '5 missed medication confirmations', time: '4 hours ago' },
  { id: 3, type: 'completion', message: '12 cycles completed this week', time: '1 day ago' },
];

export default function AdminReports() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [timeRange, setTimeRange] = useState('30d');

  const stats = {
    totalPatients: 156,
    activeCycles: 42,
    completionRate: 89,
    avgAdherence: 94,
    highRiskPatients: 6,
    messagesThisWeek: 234,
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
              <h1 className="font-bold text-slate-900 leading-none text-base sm:text-lg">Reports</h1>
              <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">Clinic performance insights</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-[100px] sm:w-[140px] text-xs sm:text-sm">
                <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
            <LanguageSwitcher />
            <Button variant="outline" size="sm" className="gap-1 sm:gap-2 hidden sm:flex" data-testid="button-export">
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-export-mobile">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">Total Patients</p>
                  <p className="text-xl sm:text-3xl font-bold text-slate-900">{stats.totalPatients}</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-blue-50 flex items-center justify-center">
                  <Users className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 sm:mt-3 text-xs sm:text-sm text-emerald-600">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> +12%
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">Active Cycles</p>
                  <p className="text-xl sm:text-3xl font-bold text-slate-900">{stats.activeCycles}</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-emerald-50 flex items-center justify-center">
                  <Activity className="h-4 w-4 sm:h-6 sm:w-6 text-emerald-600" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 sm:mt-3 text-xs sm:text-sm text-emerald-600">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> +8%
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">Completion</p>
                  <p className="text-xl sm:text-3xl font-bold text-slate-900">{stats.completionRate}%</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-purple-50 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 sm:mt-3 text-xs sm:text-sm text-emerald-600">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> +3%
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">Adherence</p>
                  <p className="text-xl sm:text-3xl font-bold text-slate-900">{stats.avgAdherence}%</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-teal-50 flex items-center justify-center">
                  <BarChart3 className="h-4 w-4 sm:h-6 sm:w-6 text-teal-600" />
                </div>
              </div>
              <Progress value={stats.avgAdherence} className="mt-2 sm:mt-3 h-1.5 sm:h-2" />
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">High Risk</p>
                  <p className="text-xl sm:text-3xl font-bold text-red-600">{stats.highRiskPatients}</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-red-50 flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 sm:mt-3 text-xs sm:text-sm text-red-600">
                <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4" /> -2
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-slate-500">Messages</p>
                  <p className="text-xl sm:text-3xl font-bold text-slate-900">{stats.messagesThisWeek}</p>
                </div>
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-orange-50 flex items-center justify-center">
                  <Activity className="h-4 w-4 sm:h-6 sm:w-6 text-orange-600" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2 sm:mt-3 text-xs sm:text-sm text-emerald-600">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> +18%
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="bg-white">
            <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
              <CardTitle className="text-sm sm:text-base">Protocol Distribution</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Breakdown by protocol type</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0 space-y-3 sm:space-y-4">
              {PROTOCOL_STATS.map((protocol) => (
                <div key={protocol.name} className="space-y-1.5 sm:space-y-2">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-slate-700 truncate mr-2">{protocol.name}</span>
                    <span className="text-slate-500 flex-shrink-0">{protocol.count} ({protocol.percentage}%)</span>
                  </div>
                  <Progress value={protocol.percentage} className="h-1.5 sm:h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
              <CardTitle className="text-sm sm:text-base">Monthly Trends</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Cycle starts and completion rates</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0">
              <div className="space-y-2 sm:space-y-3">
                {MONTHLY_STATS.map((stat) => (
                  <div key={stat.month} className="flex items-center justify-between py-1.5 sm:py-2 border-b border-slate-50 last:border-0">
                    <span className="font-medium text-slate-700 text-sm">{stat.month}</span>
                    <div className="flex items-center gap-2 sm:gap-4">
                      <Badge variant="outline" className="font-mono text-xs">{stat.cycles}</Badge>
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-xs">
                        {stat.completionRate}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="text-sm sm:text-base">Recent Alerts</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Important notifications</CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0">
            <div className="space-y-2 sm:space-y-3">
              {RECENT_ALERTS.map((alert) => (
                <div 
                  key={alert.id} 
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg bg-slate-50"
                  data-testid={`alert-${alert.id}`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <div className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      alert.type === 'high_risk' ? 'bg-red-100 text-red-600' :
                      alert.type === 'missed_med' ? 'bg-amber-100 text-amber-600' :
                      'bg-emerald-100 text-emerald-600'
                    }`}>
                      {alert.type === 'high_risk' && <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                      {alert.type === 'missed_med' && <Activity className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                      {alert.type === 'completion' && <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                    </div>
                    <span className="text-xs sm:text-sm text-slate-700 truncate">{alert.message}</span>
                  </div>
                  <span className="text-xs text-slate-400 flex-shrink-0 ml-2">{alert.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
