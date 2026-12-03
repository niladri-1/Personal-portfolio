import { useAdminData } from "@/admin/lib/adminApi";
import { Badge, Card, ErrorState, FullSpinner, PageHeader } from "@/admin/components/ui";
import { formatDateTime } from "@/utils/format";
import {
  Award,
  Briefcase,
  Eye,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";

const CARDS = [
  { key: "projects", label: "Projects", icon: FolderKanban, to: "/admin/projects" },
  { key: "certificates", label: "Certificates", icon: Award, to: "/admin/certificates" },
  { key: "skills", label: "Skills", icon: Wrench, to: "/admin/skills" },
  { key: "experience", label: "Experience", icon: Briefcase, to: "/admin/experience" },
  { key: "education", label: "Education", icon: GraduationCap, to: "/admin/education" },
  { key: "messages", label: "Messages", icon: Mail, to: "/admin/messages" },
  { key: "visitors", label: "Visitors", icon: Eye, to: "/admin/analytics" },
];

const OUTCOME_TONE = { success: "green", denied: "red", failure: "yellow" };

const DashboardPage = () => {
  const { data, error, isLoading, mutate } = useAdminData("/dashboard");

  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (isLoading || !data) return <FullSpinner />;

  const { counts, recentActivity = [] } = data.data;

  return (
    <div>
      <PageHeader title="Dashboard" icon={LayoutDashboard} subtitle="Overview of your portfolio content" />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {CARDS.map(({ key, label, icon: Icon, to }) => (
          <Link key={key} to={to}>
            <Card className="p-5 hover:bg-gray-800/80 transition-colors h-full">
              <div className="flex items-center justify-between mb-3 text-gray-400">
                <span className="text-sm">{label}</span>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-3xl font-bold">{counts[key] ?? 0}</p>
              {key === "messages" && counts.unreadMessages > 0 && (
                <p className="mt-1">
                  <Badge tone="blue">{counts.unreadMessages} unread</Badge>
                </p>
              )}
            </Card>
          </Link>
        ))}
      </div>

      <h2 className="text-xl font-semibold mb-3 gradient-text">Recent activity</h2>
      <Card className="divide-y divide-white/5">
        {recentActivity.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No activity recorded yet.</p>
        ) : (
          recentActivity.map((a) => (
            <div key={a._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <div className="flex items-center gap-3">
                <Badge tone={OUTCOME_TONE[a.outcome] || "gray"}>{a.outcome}</Badge>
                <span className="text-gray-200">{a.action}</span>
                {a.entity && <span className="text-gray-500">{a.entity}</span>}
              </div>
              <span className="text-gray-500">{formatDateTime(a.createdAt)}</span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};

export default DashboardPage;
