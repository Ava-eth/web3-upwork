import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { 
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Shield
} from "lucide-react";
import { isAdminAddress } from "@/lib/admin-config";
import { supabase } from "@/integrations/supabase/client";

interface DashboardStats {
  totalUsers: number;
  totalJobs: number;
  activeJobs: number;
  totalProposals: number;
  totalValue: number;
  appeals: number;
  verifiedUsers: number;
  completedJobs: number;
}

export function AdminDashboard() {
  const { address } = useAccount();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalJobs: 0,
    activeJobs: 0,
    totalProposals: 0,
    totalValue: 0,
    appeals: 0,
    verifiedUsers: 0,
    completedJobs: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address && isAdminAddress(address)) {
      loadStats();
    }
  }, [address]);

  const loadStats = async () => {
    try {
      // Get total users
      const { count: userCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get total jobs
      const { count: jobCount } = await supabase
        .from('jobs')
        .select('*', { count: 'exact', head: true });

      // Get active jobs
      const { count: activeCount } = await supabase
        .from('jobs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');

      // Get total proposals
      const { count: proposalCount } = await supabase
        .from('proposals')
        .select('*', { count: 'exact', head: true });

      // Get total value
      const { data: jobs } = await supabase
        .from('jobs')
        .select('budget_usdc');
      
      const totalValue = jobs?.reduce((sum, job) => sum + (job.budget_usdc || 0), 0) || 0;

      // Get appeals (if table exists)
      const { count: appealCount } = await supabase
        .from('appeals')
        .select('*', { count: 'exact', head: true })
        .catch(() => ({ count: 0 }));

      // Get verified users (if columns exist)
      const { count: verifiedCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .or('verified_developer.eq.true,verified_identity.eq.true')
        .catch(() => ({ count: 0 }));

      setStats({
        totalUsers: userCount || 0,
        totalJobs: jobCount || 0,
        activeJobs: activeCount || 0,
        totalProposals: proposalCount || 0,
        totalValue,
        appeals: appealCount || 0,
        verifiedUsers: verifiedCount || 0,
        completedJobs: (jobCount || 0) - (activeCount || 0)
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!address || !isAdminAddress(address)) {
    return (
      <div className="p-6 text-center">
        <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
        <p className="text-muted-foreground">You must be an admin to view this page.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Platform overview and management</p>
      </div>

      {/* Stats Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.totalUsers.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          trend="+12.5%"
          trendUp={true}
          color="blue"
        />
        <StatCard
          title="Active Jobs"
          value={stats.activeJobs.toLocaleString()}
          icon={<Briefcase className="w-5 h-5" />}
          subtitle={`of ${stats.totalJobs} total`}
          color="green"
        />
        <StatCard
          title="Total Value"
          value={`$${(stats.totalValue / 1000).toFixed(1)}k`}
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="USDC in contracts"
          color="purple"
        />
        <StatCard
          title="Proposals"
          value={stats.totalProposals.toLocaleString()}
          icon={<TrendingUp className="w-5 h-5" />}
          subtitle="submitted"
          color="orange"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard
          title="Verified Users"
          value={stats.verifiedUsers}
          icon={<Shield className="w-4 h-4" />}
        />
        <MiniStatCard
          title="Completed Jobs"
          value={stats.completedJobs}
          icon={<CheckCircle className="w-4 h-4" />}
        />
        <MiniStatCard
          title="Active Appeals"
          value={stats.appeals}
          icon={<AlertTriangle className="w-4 h-4" />}
        />
        <MiniStatCard
          title="Avg Response"
          value="2.4h"
          icon={<Clock className="w-4 h-4" />}
        />
      </div>

      {/* Recent Activity - Responsive Table */}
      <div className="bg-card border border-border rounded-lg">
        <div className="p-4 sm:p-6 border-b border-border">
          <h2 className="text-lg font-bold">Recent Activity</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr className="text-left text-sm">
                <th className="p-3 sm:p-4 font-medium">Type</th>
                <th className="p-3 sm:p-4 font-medium hidden sm:table-cell">User</th>
                <th className="p-3 sm:p-4 font-medium">Action</th>
                <th className="p-3 sm:p-4 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              <ActivityRow
                type="Job"
                user="0x1234...5678"
                action="Posted new job"
                time="5m ago"
                color="green"
              />
              <ActivityRow
                type="Proposal"
                user="0xabcd...ef01"
                action="Submitted proposal"
                time="12m ago"
                color="blue"
              />
              <ActivityRow
                type="Payment"
                user="0x9876...5432"
                action="Released milestone"
                time="1h ago"
                color="purple"
              />
              <ActivityRow
                type="User"
                user="0xdef0...1234"
                action="Verified identity"
                time="2h ago"
                color="orange"
              />
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions - Mobile Optimized */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <QuickActionCard
          title="Manage Users"
          description="View and manage platform users"
          action="View Users"
          href="/admin/users"
        />
        <QuickActionCard
          title="Review Appeals"
          description="Handle disputes and appeals"
          action="View Appeals"
          href="/admin/appeals"
        />
        <QuickActionCard
          title="Platform Settings"
          description="Configure platform parameters"
          action="Settings"
          href="/admin/settings"
        />
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  subtitle?: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
}

function StatCard({ title, value, icon, trend, trendUp, subtitle, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-500/10 text-blue-600',
    green: 'bg-green-500/10 text-green-600',
    purple: 'bg-purple-500/10 text-purple-600',
    orange: 'bg-orange-500/10 text-orange-600'
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-2 rounded-md ${colorClasses[color]}`}>
          {icon}
        </div>
        {trend && (
          <span className={`text-xs font-semibold ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
            {trend}
          </span>
        )}
      </div>
      <div className="text-2xl sm:text-3xl font-black mb-1">{value}</div>
      <div className="text-sm text-muted-foreground">
        {title}
        {subtitle && <span className="block text-xs mt-0.5">{subtitle}</span>}
      </div>
    </div>
  );
}

interface MiniStatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
}

function MiniStatCard({ title, value, icon }: MiniStatCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-muted rounded-md text-muted-foreground">
          {icon}
        </div>
        <div>
          <div className="text-lg font-bold">{value}</div>
          <div className="text-xs text-muted-foreground">{title}</div>
        </div>
      </div>
    </div>
  );
}

interface ActivityRowProps {
  type: string;
  user: string;
  action: string;
  time: string;
  color: 'green' | 'blue' | 'purple' | 'orange';
}

function ActivityRow({ type, user, action, time, color }: ActivityRowProps) {
  const colorClasses = {
    green: 'bg-green-500/10 text-green-600',
    blue: 'bg-blue-500/10 text-blue-600',
    purple: 'bg-purple-500/10 text-purple-600',
    orange: 'bg-orange-500/10 text-orange-600'
  };

  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/50">
      <td className="p-3 sm:p-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${colorClasses[color]}`}>
          {type}
        </span>
      </td>
      <td className="p-3 sm:p-4 font-mono text-xs hidden sm:table-cell">{user}</td>
      <td className="p-3 sm:p-4">{action}</td>
      <td className="p-3 sm:p-4 text-right text-muted-foreground">{time}</td>
    </tr>
  );
}

interface QuickActionCardProps {
  title: string;
  description: string;
  action: string;
  href: string;
}

function QuickActionCard({ title, description, action, href }: QuickActionCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-4 sm:p-6 hover:border-primary/60 transition">
      <h3 className="font-bold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4">{description}</p>
      <a
        href={href}
        className="inline-flex items-center text-sm font-semibold text-primary hover:underline"
      >
        {action} →
      </a>
    </div>
  );
}
