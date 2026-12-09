import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/components/DashboardLayout";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageCircleQuestion,
  Plus,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";

interface JobListing {
  id: string;
  job_id: string;
  job_profile: string;
  company_name: string;
  status: string;
  created_at: string;
  interview_questions: string | null;
}

interface ActivityLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

interface ShortlistedCandidate {
  id: string;
  name: string;
  email: string;
  job_id: string;
  vote: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [applicantCount, setApplicantCount] = useState<Record<string, number>>({});
  const [totalCandidatesCount, setTotalCandidatesCount] = useState(0);
  const [shortlistedCount, setShortlistedCount] = useState(0);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [shortlistedCandidates, setShortlistedCandidates] = useState<ShortlistedCandidate[]>([]);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
    }
  }, [user?.id]);

  const fetchDashboardData = async () => {
    if (!user?.id) return;

    setLoading(true);
    setLoadError(false);
    try {
      // Fetch jobs
      const { data: jobsData, error: jobsError } = await (supabase as any)
        .from("job_listings")
        .select("*")
        .eq("hr_user_id", user.id)
        .order("created_at", { ascending: false });

      if (jobsError) throw jobsError;
      setJobs(jobsData || []);

      // Fetch all candidates for this HR
      if (jobsData && jobsData.length > 0) {
        const jobIds = jobsData.map((job: any) => job.job_id);

        const { data: candidatesData, error: candidatesError } = await (supabase as any)
          .from("ai_analysed_resume")
          .select("*")
          .in("job_id", jobIds);

        if (!candidatesError && candidatesData) {
          // Count applicants per job
          const counts: Record<string, number> = {};
          candidatesData.forEach((app: any) => {
            counts[app.job_id] = (counts[app.job_id] || 0) + 1;
          });
          setApplicantCount(counts);

          // Total candidates
          setTotalCandidatesCount(candidatesData.length);

          // Shortlisted count and candidates
          const shortlisted = candidatesData.filter((c: any) => c.status === "shortlisted");
          setShortlistedCount(shortlisted.length);
          setShortlistedCandidates(shortlisted);

          // Generate activity logs (sorted by newest first)
          const logs: ActivityLog[] = candidatesData
            .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, 10)
            .map((candidate: any, idx: number) => ({
              id: `${idx}`,
              action: "New Application",
              details: `${candidate.name} applied for ${jobsData.find((j: any) => j.job_id === candidate.job_id)?.job_profile || "Unknown Position"}`,
              timestamp: new Date(candidate.created_at).toLocaleString(),
            }));
          setActivityLogs(logs);
        }
      }
    } catch (error: any) {
      console.error("Error fetching dashboard data:", error);
      setLoadError(true);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  };

  const activeJobs = jobs.filter((job) => job.status === "Active").length;

  // Helper function to parse interview questions
  const parseInterviewQuestions = (questions: string | null): string[] => {
    if (!questions) return [];
    try {
      const parsed = JSON.parse(questions);
      if (Array.isArray(parsed)) return parsed;
      return [questions];
    } catch {
      // If not JSON, split by newlines or return as single item
      if (questions.includes("\n")) {
        return questions.split("\n").filter((q) => q.trim());
      }
      return [questions];
    }
  };

  // --- Derived view model ---------------------------------------------------
  const isLoading = authLoading || loading || (!!user?.id && !hasLoaded);
  const pendingCount = Math.max(0, totalCandidatesCount - shortlistedCount);
  const shortlistRate = totalCandidatesCount > 0 ? Math.round((shortlistedCount / totalCandidatesCount) * 100) : 0;
  const shortlistShare = totalCandidatesCount > 0 ? (shortlistedCount / totalCandidatesCount) * 100 : 0;
  const openJobs = jobs.filter((job) => job.status === "Active").slice(0, 5);
  const recruiter = user?.email?.split("@")[0] || "there";

  return (
    <DashboardLayout
      title="Dashboard"
      description={`Welcome back, ${recruiter} — here's your recruitment overview`}
      actions={
        <>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={fetchDashboardData}
            disabled={isLoading}
            aria-label="Refresh dashboard data"
          >
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          <Button asChild size="sm">
            <Link to="/">
              <Plus />
              New job
            </Link>
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {/* ---- KPI row: the four numbers worth interrupting someone for ---- */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MetricSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total candidates"
              value={totalCandidatesCount}
              icon={Users}
              tone="brand"
              hint={jobs.length > 0 ? `Across ${jobs.length} ${jobs.length === 1 ? "listing" : "listings"}` : "No listings yet"}
            />
            <MetricCard
              title="Active jobs"
              value={activeJobs}
              icon={Briefcase}
              tone="neutral"
              hint={`${jobs.length} total ${jobs.length === 1 ? "listing" : "listings"}`}
            />
            <MetricCard
              title="Shortlisted"
              value={shortlistedCount}
              icon={TrendingUp}
              tone="success"
              trend={totalCandidatesCount > 0 ? `${shortlistRate}% of applicants` : undefined}
              trendDirection={shortlistedCount > 0 ? "up" : "flat"}
            />
            <MetricCard
              title="Pending review"
              value={pendingCount}
              icon={Clock}
              tone="warning"
              hint={pendingCount > 0 ? "Waiting on a recruiter decision" : "Nothing in the queue"}
            />
          </div>
        )}

        {/* ---- Error: inline and retryable, not just a toast --------------- */}
        {loadError && !isLoading && (
          <Card className="border-destructive/30 bg-destructive-subtle">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <AlertCircle className="size-4 shrink-0 text-destructive" />
              <div className="min-w-0 flex-1">
                <p className="text-base font-medium text-foreground">Couldn't load your dashboard</p>
                <p className="text-sm text-muted-foreground">
                  The request to Supabase failed. Your data is safe — try again.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={fetchDashboardData}>
                <RefreshCw />
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ---- Asymmetric 12-col body: pipeline left, context right ------- */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Active openings — the widest, densest surface on the page. */}
          <Card className="lg:col-span-8">
            <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 border-b border-border">
              <div className="min-w-0">
                <CardTitle>Active job openings</CardTitle>
                <CardDescription>
                  {activeJobs > 0
                    ? `${activeJobs} open ${activeJobs === 1 ? "role" : "roles"} collecting applications`
                    : "Roles currently accepting applications"}
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/jobs">
                  All jobs
                  <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="divide-hairline">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <JobRowSkeleton key={i} />
                  ))}
                </div>
              ) : openJobs.length === 0 ? (
                <div className="p-5">
                  <div className="empty-state">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Briefcase className="size-5" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-md font-semibold text-foreground">No active job openings</p>
                      <p className="text-sm text-muted-foreground">
                        Publish a role and candidates can start applying right away.
                      </p>
                    </div>
                    <Button asChild size="sm">
                      <Link to="/">
                        <Plus />
                        Create a job
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <ul className="divide-hairline">
                  {openJobs.map((job) => {
                    const questions = parseInterviewQuestions(job.interview_questions);
                    const hasQuestions = questions.length > 0;
                    const expanded = expandedJobId === job.id;
                    const applicants = applicantCount[job.job_id] || 0;

                    const summary = (
                      <div className="flex w-full items-center gap-4 px-5 py-3.5 text-left">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-medium text-foreground">{job.job_profile}</p>
                          <p className="truncate text-sm text-muted-foreground">{job.company_name}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          <div className="text-right">
                            <p className="tabular text-md font-semibold text-foreground">{applicants}</p>
                            <p className="text-xs text-muted-foreground">
                              {applicants === 1 ? "applicant" : "applicants"}
                            </p>
                          </div>
                          <StatusBadge status={job.status} />
                          {hasQuestions ? (
                            expanded ? (
                              <ChevronUp className="size-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="size-4 text-muted-foreground" />
                            )
                          ) : (
                            <span className="size-4" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    );

                    return (
                      <li key={job.id}>
                        {hasQuestions ? (
                          <button
                            type="button"
                            className="block w-full transition-colors duration-150 hover:bg-accent"
                            aria-expanded={expanded}
                            aria-controls={`job-questions-${job.id}`}
                            onClick={() => setExpandedJobId(expanded ? null : job.id)}
                          >
                            {summary}
                          </button>
                        ) : (
                          summary
                        )}

                        {expanded && hasQuestions && (
                          <div id={`job-questions-${job.id}`} className="border-t border-border bg-surface px-5 py-4">
                            <div className="mb-3 flex items-center gap-2">
                              <MessageCircleQuestion className="size-3.5 text-muted-foreground" />
                              <span className="section-label">Suggested interview questions</span>
                            </div>
                            <ol className="space-y-2">
                              {questions.map((question, index) => (
                                <li
                                  key={index}
                                  className="flex gap-3 rounded-xl bg-card px-3 py-2.5"
                                >
                                  <span className="tabular flex size-5 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-2xs font-semibold text-primary">
                                    {index + 1}
                                  </span>
                                  <p className="text-base leading-relaxed text-foreground">{question}</p>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Right rail: where the pipeline stands, then what just happened. */}
          <div className="space-y-5 lg:col-span-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Candidate pipeline</CardTitle>
                <CardDescription>Split of every applicant you've received</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-1.5 w-full rounded-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                ) : totalCandidatesCount === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No applicants yet. Share a job link and this fills in automatically.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div
                      className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={`${shortlistedCount} shortlisted and ${pendingCount} pending of ${totalCandidatesCount} candidates`}
                    >
                      <div className="h-full bg-success" style={{ width: `${shortlistShare}%` }} />
                      <div className="h-full bg-warning" style={{ width: `${100 - shortlistShare}%` }} />
                    </div>
                    <dl className="divide-hairline">
                      <PipelineRow dot="bg-success" label="Shortlisted" value={shortlistedCount} />
                      <PipelineRow dot="bg-warning" label="Pending review" value={pendingCount} />
                    </dl>
                    <Button asChild variant="subtle" size="sm" className="w-full">
                      <Link to="/candidates">
                        Review candidates
                        <ArrowRight />
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Latest 10 applications</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="space-y-4 p-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex gap-3">
                        <Skeleton className="mt-1 size-2 shrink-0 rounded-full" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <Skeleton className="h-3 w-24" />
                          <Skeleton className="h-3 w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activityLogs.length === 0 ? (
                  <div className="p-5">
                    <div className="empty-state py-10">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Activity className="size-5" />
                      </span>
                      <div className="space-y-1">
                        <p className="text-md font-semibold text-foreground">No recent activity</p>
                        <p className="text-sm text-muted-foreground">
                          New applications show up here as soon as they land.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <ScrollArea className="h-[360px]">
                    <ol className="space-y-4 p-5">
                      {activityLogs.map((log) => (
                        <li key={log.id} className="flex gap-3">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-medium text-foreground">{log.action}</p>
                            <p className="text-sm text-muted-foreground">{log.details}</p>
                            <p className="tabular mt-0.5 text-xs text-muted-foreground">{log.timestamp}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

/** One line of the pipeline breakdown. */
function PipelineRow({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <dt className="flex items-center gap-2 text-base text-muted-foreground">
        <span className={`size-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </dt>
      <dd className="tabular text-base font-semibold text-foreground">{value}</dd>
    </div>
  );
}

/** KPI placeholder shaped exactly like MetricCard so nothing shifts on load. */
function MetricSkeleton() {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-7 rounded-md" />
      </div>
      <Skeleton className="mt-3 h-7 w-16" />
      <Skeleton className="mt-2 h-3 w-28" />
    </Card>
  );
}

function JobRowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-28" />
      </div>
      <Skeleton className="h-8 w-10" />
      <Skeleton className="h-5 w-20 rounded-md" />
    </div>
  );
}
