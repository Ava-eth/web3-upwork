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
import { shortAddress } from "@/lib/marketplace";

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

interface ActivityItem {
  id: string;
  activity_type: string;
  user_address: string;
  action_description: string;
  created_at: string;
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
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [avgResponseTime, setAvgResponseTime] = useState<string>("--");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address && isAdminAddress(address)) {
      loadStats();
      loadRecentActivity();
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

  const loadRecentActivity = async () => {
    try {
      const { data: activities, error } = await supabase
        .from('activity_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error loading activity:', error);
        setRecentActivity([]);
      } else {
        setRecentActivity(activities || []);
      }
    } catch (error) {
      console.error('Error loading activity:', error);
      setRecentActivity([]);
    }

    // Calculate average response time from proposals
    try {
      const { data: proposals } = await supabase
        .from('proposals')
        .select('created_at, job_id, jobs(created_at)')
        .not('jobs', 'is', null)
        .limit(100);

      if (proposals && proposals.length > 0) {
        const responseTimes = proposals.map(p => {
          const jobTime = new Date(p.jobs.created_at).getTime();
          const proposalTime = new Date(p.created_at).getTime();
          return (proposalTime - jobTime) / (1000 * 60 * 60); // hours
        }).filter(t => t >= 0 && t < 168); // Filter valid times (less than a week)

        if (responseTimes.length > 0) {
          const avg = responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length;
          setAvgResponseTime(`${avg.toFixed(1)}h`);
        }
      }
    } catch (error) {
      console.error('Error calculating response time:', error);
    }
  };

  const getActivityColor = (type: string): 'green' | 'blue' | 'purple' | 'orange' => {
    if (type.includes('job')) return 'green';
    if (type.includes('proposal')) return 'blue';
    if (type.includes('payment') || type.includes('milestone')) return 'purple';
    return 'orange';
  };

  const getActivityTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      'job_posted': 'Job',
      'proposal_submitted': 'Proposal',
      'milestone_paid': 'Payment',
      'user_verified': 'User',
      'review_posted': 'Review',
      'job_completed': 'Job',
      'appeal_created': 'Appeal'
    };
    return labels[type] || 'Activity';
  };

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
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
          value={avgResponseTime}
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
              {recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <ActivityRow
                    key={activity.id}
                    type={getActivityTypeLabel(activity.activity_type)}
                    user={shortAddress(activity.user_address)}
                    action={activity.action_description}
                    time={formatTimeAgo(activity.created_at)}
                    color={getActivityColor(activity.activity_type)}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted-foreground">
                    No recent activity. Activity will appear here as users interact with the platform.
                  </td>
                </tr>
              )}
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
