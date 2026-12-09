import { useState, useEffect, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatusBadge } from "@/components/StatusBadge";
import { RoleMatchProgress } from "@/components/RoleMatchProgress";
import { CandidateRating } from "@/components/CandidateRating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Download,
  GraduationCap,
  Loader2,
  type LucideIcon,
  Mail,
  MapPin,
  Phone,
  Scale,
  Search,
  Send,
  Sparkles,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";

interface AnalyzedResume {
  id: string;
  job_id: string;
  name: string;
  phone: string;
  city: string;
  email: string;
  educational_details: string;
  job_history: string;
  skills: string;
  summarize: string;
  vote: string;
  consideration: string;
  cv_url: string;
  created_at: string;
  status: string;
}

interface JobListing {
  id: string;
  job_id: string;
  job_profile: string;
  job_description: string;
  company_name: string;
  status: string;
  created_at: string;
}

interface CandidateWithJob extends AnalyzedResume {
  job_profile?: string;
  company_name?: string;
}

// Helper function to download file without being blocked by ad blockers
const downloadFile = (url: string, filename?: string) => {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  if (filename) {
    link.download = filename;
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const initialsOf = (name?: string | null) => name?.trim().substring(0, 2).toUpperCase() || "??";

/**
 * `vote` arrives from the analysis pipeline either as a 0–10 score or as a
 * literal verdict word. Read both so neither rendering lies about the data:
 * the raw value is always shown, the verdict is derived only when it's a score.
 */
const readVote = (vote?: string | null) => {
  const raw = (vote ?? "").toString().trim();
  const lower = raw.toLowerCase();
  if (lower === "yes" || lower === "maybe" || lower === "no") {
    return { raw, score: null as number | null, verdict: lower };
  }
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return { raw, score: null as number | null, verdict: null as string | null };
  return { raw, score: parsed, verdict: parsed >= 7.5 ? "yes" : parsed >= 5 ? "maybe" : "no" };
};

/** Overline + one line of value. The unit of the detail panel's fact grid. */
function Fact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 px-4 py-3", className)}>
      <p className="section-label">{label}</p>
      <div className="mt-1.5 min-w-0">{children}</div>
    </div>
  );
}

/**
 * A block of AI-generated prose. Measure is capped at ~62ch so long text stays
 * readable instead of running the full panel width.
 */
function AnalysisBlock({
  label,
  icon: Icon,
  text,
  empty,
  tone = "neutral",
}: {
  label: string;
  icon: LucideIcon;
  text?: string | null;
  empty: string;
  tone?: "neutral" | "success";
}) {
  const body = text?.trim();
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <h3 className="section-label">{label}</h3>
      </div>
      <p
        className={cn("max-w-[62ch] whitespace-pre-wrap text-base leading-relaxed",
          tone === "success"
            ? "rounded-xl bg-success-subtle p-3 text-foreground"
            : body
              ? "text-foreground"
              : "text-muted-foreground",
        )}
      >
        {body || empty}
      </p>
    </section>
  );
}

/** Table rows shaped like the real thing, so data landing doesn't shift layout. */
function RowSkeleton({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: 6 }).map((_, row) => (
        <TableRow key={row} className="hover:bg-transparent">
          {Array.from({ length: columns }).map((__, col) => (
            <TableCell key={col}>
              {col === 0 ? (
                <Skeleton className="size-4 rounded-sm" />
              ) : col === 1 ? (
                <div className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                </div>
              ) : (
                <Skeleton className="h-3 w-full max-w-[120px]" />
              )}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function CardSkeleton() {
  return (
    <div className="divide-hairline">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          </div>
          <Skeleton className="h-1.5 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-7 w-8" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Mobile fallback for the table: one card per candidate, nothing hidden. */
function CandidateCard({
  candidate,
  selected,
  showRole,
  onToggle,
  onView,
}: {
  candidate: CandidateWithJob;
  selected: boolean;
  showRole: boolean;
  onToggle: () => void;
  onView: () => void;
}) {
  const { raw, score, verdict } = readVote(candidate.vote);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <Checkbox
          className="mt-1"
          checked={selected}
          onCheckedChange={onToggle}
          aria-label={`Select ${candidate.name || "candidate"}`}
        />
        <Avatar className="size-9">
          <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
            {initialsOf(candidate.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{candidate.name || "Unknown"}</p>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{candidate.city || "N/A"}</span>
          </p>
        </div>
        <StatusBadge status={candidate.status || "new"} />
      </div>

      {showRole && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Briefcase className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {candidate.job_profile}
            {candidate.company_name ? ` · ${candidate.company_name}` : ""}
          </span>
        </p>
      )}

      <div className="flex items-center gap-3">
        <span className="tabular text-base font-semibold text-foreground">
          {raw || "N/A"}
          {score !== null && <span className="text-sm font-normal text-muted-foreground">/10</span>}
        </span>
        <CandidateRating vote={verdict} size="sm" showLabel />
      </div>
      <RoleMatchProgress percentage={(score ?? 0) * 10} className="max-w-none" />

      <div className="space-y-1 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <Mail className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{candidate.email || "N/A"}</span>
        </p>
        <p className="flex items-center gap-2">
          <Phone className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{candidate.phone || "N/A"}</span>
        </p>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="flex-1" onClick={onView}>
          View details
        </Button>
        {candidate.cv_url && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Download resume for ${candidate.name || "candidate"}`}
            onClick={() => downloadFile(candidate.cv_url, `${candidate.name || "resume"}.pdf`)}
          >
            <Download />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Candidates() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchJobId, setSearchJobId] = useState("");
  const [candidates, setCandidates] = useState<CandidateWithJob[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [allCandidatesLoaded, setAllCandidatesLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWithJob | null>(null);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [isJobSpecificView, setIsJobSpecificView] = useState(false);
  const [currentJobProfile, setCurrentJobProfile] = useState("");
  const [currentCompanyName, setCurrentCompanyName] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [isSendingEmails, setIsSendingEmails] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [comparisonResults, setComparisonResults] = useState<any>(null);
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    if (user?.id) {
      const jobId = searchParams.get("jobId");
      if (jobId) {
        // If coming from Jobs page with a specific jobId, only load that job's candidates
        fetchJobsOnly().then((jobsData) => {
          if (jobsData && jobsData.length > 0) {
            handleViewJobCandidates(jobId, jobsData);
          }
        });
      } else {
        // Otherwise load all candidates
        fetchJobsAndCandidates();
      }
    }
  }, [user?.id, searchParams]);

  const fetchJobsOnly = async () => {
    if (!user?.id) return;
    try {
      const { data: jobsData, error: jobsError } = await (supabase as any)
        .from("job_listings")
        .select("*")
        .eq("hr_user_id", user.id)
        .order("created_at", { ascending: false });

      if (jobsError) throw jobsError;
      setJobs(jobsData || []);
      return jobsData;
    } catch (error: any) {
      console.error("Error fetching jobs:", error);
      toast.error("Failed to load jobs");
      return [];
    }
  };

  const fetchJobsAndCandidates = async () => {
    if (!user?.id) return;
    setLoading(true);
    
    try {
      // Fetch jobs first
      const { data: jobsData, error: jobsError } = await (supabase as any)
        .from("job_listings")
        .select("*")
        .eq("hr_user_id", user.id)
        .order("created_at", { ascending: false });

      if (jobsError) throw jobsError;
      setJobs(jobsData || []);

      // Get all job_ids for this user
      const jobIds = (jobsData || []).map((j: JobListing) => j.job_id);
      
      if (jobIds.length > 0) {
        // Fetch all candidates for these jobs
        const { data: candidatesData, error: candidatesError } = await (supabase as any)
          .from("ai_analysed_resume")
          .select("*")
          .in("job_id", jobIds)
          .order("created_at", { ascending: false });

        if (candidatesError) throw candidatesError;

        // Fetch applicants to get cv_url with created_at for proper matching
        const { data: applicantsData, error: applicantsError } = await (supabase as any)
          .from("applicants")
          .select("email, cv_url, job_id, name, created_at")
          .in("job_id", jobIds);

        if (applicantsError) throw applicantsError;

        // Map candidates with job info and cv_url from applicants
        // Match by finding the applicant with closest created_at timestamp
        const candidatesWithJob = (candidatesData || []).map((c: AnalyzedResume) => {
          const job = (jobsData || []).find((j: JobListing) => j.job_id === c.job_id);
          
          // Filter applicants with same job_id and email
          const matchingApplicants = (applicantsData || []).filter(
            (a: any) => a.email === c.email && a.job_id === c.job_id
          );
          
          // Find the applicant with closest created_at to the candidate's created_at
          let closestApplicant = null;
          let minTimeDiff = Infinity;
          const candidateTime = new Date(c.created_at).getTime();
          
          for (const applicant of matchingApplicants) {
            const applicantTime = new Date(applicant.created_at).getTime();
            const timeDiff = Math.abs(candidateTime - applicantTime);
            if (timeDiff < minTimeDiff) {
              minTimeDiff = timeDiff;
              closestApplicant = applicant;
            }
          }
          
          return {
            ...c,
            cv_url: closestApplicant?.cv_url || c.cv_url,
            job_profile: job?.job_profile || "Unknown Role",
            company_name: job?.company_name || "Unknown Company"
          };
        });

        setCandidates(candidatesWithJob);
        setAllCandidatesLoaded(true);
      }
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };


  const handleSearch = async () => {
    if (!searchJobId.trim()) {
      toast.error("Please enter a Job ID");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("ai_analysed_resume")
        .select("*")
        .eq("job_id", searchJobId.trim());

      if (error) throw error;

      if (!data || data.length === 0) {
        toast.error("No candidates found for this Job ID");
        setCandidates([]);
        return;
      }

      setCandidates(data);
      setIsJobSpecificView(false);
      toast.success(`Found ${data.length} candidate(s)`);
    } catch (error: any) {
      console.error("Error searching candidates:", error);
      toast.error("Failed to search candidates");
    } finally {
      setLoading(false);
    }
  };

  const handleViewJobCandidates = async (jobId: string, jobsData?: JobListing[]) => {
    setLoading(true);
    setIsJobSpecificView(true);
    setSelectedCandidates([]); // Clear selection when switching jobs
    
    // Find the job first to set context (use passed jobsData or state)
    const jobsToSearch = jobsData || jobs;
    const job = jobsToSearch.find(j => j.job_id === jobId);
    if (job) {
      setCurrentJobProfile(job.job_profile);
      setCurrentCompanyName(job.company_name);
    }
    
    try {
      // Fetch only candidates for this specific job
      const { data, error } = await (supabase as any)
        .from("ai_analysed_resume")
        .select("*")
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch only applicants for this specific job to get cv_url
      const { data: applicantsData, error: applicantsError } = await (supabase as any)
        .from("applicants")
        .select("id, email, cv_url, job_id, name, created_at")
        .eq("job_id", jobId);

      if (applicantsError) throw applicantsError;

      // Map candidates with cv_url from applicants using timestamp matching
      // Each candidate gets matched to their specific applicant record
      const candidatesWithCv = (data || []).map((c: AnalyzedResume) => {
        // Filter applicants with same email for this job
        const matchingApplicants = (applicantsData || []).filter(
          (a: any) => a.email === c.email
        );
        
        // Find the applicant with closest created_at to the candidate's created_at
        let closestApplicant = null;
        let minTimeDiff = Infinity;
        const candidateTime = new Date(c.created_at).getTime();
        
        for (const applicant of matchingApplicants) {
          const applicantTime = new Date(applicant.created_at).getTime();
          const timeDiff = Math.abs(candidateTime - applicantTime);
          if (timeDiff < minTimeDiff) {
            minTimeDiff = timeDiff;
            closestApplicant = applicant;
          }
        }
        
        return {
          ...c,
          cv_url: closestApplicant?.cv_url || c.cv_url,
          job_profile: job?.job_profile || "Unknown Role",
          company_name: job?.company_name || "Unknown Company"
        };
      });

      setCandidates(candidatesWithCv);
    } catch (error: any) {
      console.error("Error fetching candidates:", error);
      toast.error("Failed to load candidates");
    } finally {
      setLoading(false);
    }
  };

  const handleViewAllCandidates = async () => {
    setIsJobSpecificView(false);
    setCurrentJobProfile("");
    setCurrentCompanyName("");
    setSearchJobId("");
    setSearchParams({});
    setSelectedCandidates([]);
    // Reload all candidates from all jobs
    await fetchJobsAndCandidates();
  };

  const handleCompareCandidates = async () => {
    if (selectedCandidates.length < 2 || selectedCandidates.length > 10) {
      toast.error("Please select 2-10 candidates to compare");
      return;
    }

    setIsComparing(true);
    try {
      const selectedCandidateData = candidates.filter(c => selectedCandidates.includes(c.id));
      const job = jobs.find(j => j.job_id === candidates[0]?.job_id);

      const response = await fetch('https://n8n.srv898271.hstgr.cloud/webhook/compare_candidates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hr_user_id: user?.id,
          job_id: candidates[0]?.job_id,
          job_title: job?.job_profile || currentJobProfile,
          job_description: job?.job_description || "",
          candidates: selectedCandidateData.map(c => ({
            id: c.id,
            name: c.name,
            email: c.email,
            phone: c.phone,
            city: c.city,
            skills: c.skills,
            educational_details: c.educational_details,
            job_history: c.job_history,
            summarize: c.summarize,
            vote: c.vote,
            consideration: c.consideration,
          })),
        }),
      });

      if (!response.ok) throw new Error('Failed to compare candidates');

      const data = await response.json();
      // Normalize rankings from different possible webhook response shapes (object or array)
      let rankings: any[] | null = null;

      if (Array.isArray(data)) {
        const content = data[0]?.message?.content;
        if (content) {
          if (typeof content === "string") {
            try {
              const parsed = JSON.parse(content);
              rankings = parsed.rankings || parsed;
            } catch (e) {
              console.error("Failed to parse string content from comparison webhook:", e);
            }
          } else {
            rankings = content.rankings || content;
          }
        }
      } else if (data?.message?.content) {
        const content = data.message.content;
        if (typeof content === "string") {
          try {
            const parsed = JSON.parse(content);
            rankings = parsed.rankings || parsed;
          } catch (e) {
            console.error("Failed to parse string content from comparison webhook (object):", e);
          }
        } else {
          rankings = content.rankings || content;
        }
      }

      if (!rankings || !Array.isArray(rankings)) {
        console.error("Unexpected comparison webhook response shape", data);
        toast.error("Received unexpected comparison data format from AI");
        return;
      }

      console.log("Comparison rankings:", rankings);
      setComparisonResults(rankings);
      setShowComparison(true);
      toast.success("Candidates compared successfully!");
    } catch (error: any) {
      console.error("Error comparing candidates:", error);
      toast.error("Failed to compare candidates");
    } finally {
      setIsComparing(false);
    }
  };

  const handleToggleCandidate = (candidateId: string) => {
    setSelectedCandidates(prev => 
      prev.includes(candidateId) 
        ? prev.filter(id => id !== candidateId)
        : [...prev, candidateId]
    );
  };

  const handleSelectAll = () => {
    if (selectedCandidates.length === filteredCandidates.length) {
      setSelectedCandidates([]);
    } else {
      setSelectedCandidates(filteredCandidates.map(c => c.id));
    }
  };

  const handleShortlistAndSendEmails = async () => {
    if (selectedCandidates.length === 0) {
      toast.error("Please select at least one candidate");
      return;
    }

    if (!isJobSpecificView) {
      toast.error("This action is only available when viewing job-specific candidates");
      return;
    }

    setIsSendingEmails(true);
    try {
      // Get selected candidate details
      const selectedCandidateData = candidates.filter(c => selectedCandidates.includes(c.id));
      
      // Get current job's candidates that are not selected and still in 'new' status
      const jobId = candidates[0]?.job_id;
      const nonSelectedNewCandidates = candidates.filter(
        c => !selectedCandidates.includes(c.id) && (!c.status || c.status === 'new')
      ).map(c => c.id);
      
      // Update selected candidates to 'shortlisted'
      const { error: shortlistError } = await supabase
        .from("ai_analysed_resume")
        .update({ status: 'shortlisted' })
        .in('id', selectedCandidates);

      if (shortlistError) throw shortlistError;

      // Update non-selected new candidates to 'rejected'
      if (nonSelectedNewCandidates.length > 0) {
        const { error: rejectError } = await supabase
          .from("ai_analysed_resume")
          .update({ status: 'rejected' })
          .in('id', nonSelectedNewCandidates);

        if (rejectError) throw rejectError;
      }

      // Send emails to webhook
      const emails = selectedCandidateData.map(c => c.email);
      const response = await fetch('https://n8n.srv898271.hstgr.cloud/webhook/selected_candidates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emails,
          job_profile: currentJobProfile,
          company_name: currentCompanyName
        }),
      });

      if (!response.ok) throw new Error('Failed to send emails');

      toast.success(
        `Successfully shortlisted ${selectedCandidates.length} candidate(s)${
          nonSelectedNewCandidates.length > 0 
            ? ` and marked ${nonSelectedNewCandidates.length} as rejected` 
            : ''
        }`
      );
      
      // Refresh candidates to show updated status
      if (jobId) {
        await handleViewJobCandidates(jobId);
      }
      
      setSelectedCandidates([]);
    } catch (error: any) {
      console.error("Error shortlisting candidates:", error);
      toast.error("Failed to shortlist candidates and send emails");
    } finally {
      setIsSendingEmails(false);
    }
  };

  const getFilteredCandidates = () => {
    if (statusFilter === "all") return candidates;
    if (statusFilter === "new") return candidates.filter(c => !c.status || c.status === "new");
    if (statusFilter === "shortlisted") return candidates.filter(c => c.status === "shortlisted");
    if (statusFilter === "rejected") return candidates.filter(c => c.status === "rejected");
    if (statusFilter === "interviewed") return candidates.filter(c => c.status === "interviewed");
    return candidates;
  };

  const filteredCandidates = getFilteredCandidates();

  // Counts for the filter toolbar — derived only, the filter itself is unchanged.
  const statusCounts = {
    all: candidates.length,
    new: candidates.filter((c) => !c.status || c.status === "new").length,
    shortlisted: candidates.filter((c) => c.status === "shortlisted").length,
  };

  const isBusy = loading || authLoading;
  const columnCount = isJobSpecificView ? 8 : 9;
  const selectedVote = selectedCandidate ? readVote(selectedCandidate.vote) : null;

  return (
    <DashboardLayout
      title={isJobSpecificView ? `Candidates · ${currentJobProfile}` : "All candidates"}
      description={
        isJobSpecificView
          ? `${currentCompanyName} · ${filteredCandidates.length} candidate${filteredCandidates.length === 1 ? "" : "s"}`
          : "Review and manage candidates across every job opening"
      }
      actions={
        isJobSpecificView ? (
          <Button variant="outline" size="sm" onClick={handleViewAllCandidates}>
            <ArrowLeft />
            All jobs
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* ---- Toolbar: search + status filter in one row ------------------ */}
        <div className="surface-panel flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Label htmlFor="candidate-job-search" className="sr-only">
              Search by Job ID
            </Label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="candidate-job-search"
              placeholder="Search by Job ID…"
              value={searchJobId}
              onChange={(e) => setSearchJobId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-8"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={handleSearch} disabled={loading}>
              Search
            </Button>
            {candidates.length > 0 && (
              <Button variant="ghost" onClick={handleViewAllCandidates}>
                Clear
              </Button>
            )}
          </div>

          <div className="hidden h-6 w-px shrink-0 bg-border lg:block" aria-hidden="true" />

          <Tabs value={statusFilter} onValueChange={setStatusFilter}>
            <TabsList className="h-9 w-full lg:w-auto">
              <TabsTrigger value="all" className="flex-1 gap-1.5 lg:flex-none">
                All <span className="tabular text-xs text-muted-foreground">{statusCounts.all}</span>
              </TabsTrigger>
              <TabsTrigger value="new" className="flex-1 gap-1.5 lg:flex-none">
                New <span className="tabular text-xs text-muted-foreground">{statusCounts.new}</span>
              </TabsTrigger>
              <TabsTrigger value="shortlisted" className="flex-1 gap-1.5 lg:flex-none">
                Shortlisted <span className="tabular text-xs text-muted-foreground">{statusCounts.shortlisted}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* ---- Bulk action bar, only once something is selected ------------ */}
        {selectedCandidates.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface px-3 py-2">
            <span className="tabular text-base font-medium text-foreground">
              {selectedCandidates.length} selected
            </span>
            <Button variant="link" className="text-sm" onClick={() => setSelectedCandidates([])}>
              Clear
            </Button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button
                onClick={handleCompareCandidates}
                disabled={isComparing || selectedCandidates.length < 2 || selectedCandidates.length > 10}
                variant="outline"
                size="sm"
              >
                {isComparing ? <Loader2 className="animate-spin" /> : <Scale />}
                {isComparing ? "Comparing…" : `Compare (${selectedCandidates.length})`}
              </Button>
              {isJobSpecificView && (
                <Button onClick={handleShortlistAndSendEmails} disabled={isSendingEmails} size="sm">
                  {isSendingEmails ? <Loader2 className="animate-spin" /> : <Send />}
                  Shortlist &amp; email ({selectedCandidates.length})
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ---- The pipeline ----------------------------------------------- */}
        {isBusy ? (
          <div className="surface-panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3.5 w-16" />
            </div>
            <div className="hidden md:block">
              <Table containerClassName="max-h-[calc(100vh-21rem)] min-h-[12rem]" className="min-w-[900px]">
                <TableHeader>
                  <TableRow>
                    {Array.from({ length: columnCount }).map((_, i) => (
                      <TableHead key={i}>
                        <Skeleton className="h-2.5 w-16" />
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <RowSkeleton columns={columnCount} />
                </TableBody>
              </Table>
            </div>
            <div className="md:hidden">
              <CardSkeleton />
            </div>
          </div>
        ) : candidates.length === 0 ? (
          <div className="empty-state">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface">
              <Users className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-md font-semibold text-foreground">
                {jobs.length === 0
                  ? "No jobs yet"
                  : isJobSpecificView
                    ? "No applicants for this role"
                    : "No candidates yet"}
              </p>
              <p className="mx-auto max-w-[46ch] text-sm text-muted-foreground">
                {jobs.length === 0
                  ? "Create your first job opening and candidates will appear here as soon as they apply."
                  : isJobSpecificView
                    ? "Nobody has applied for this job yet. Share the application link, or review candidates on your other openings."
                    : "No candidates have come through on any of your jobs. Share your application links to start collecting applicants."}
              </p>
            </div>
            {jobs.length === 0 ? (
              <Button asChild size="sm">
                <Link to="/jobs">
                  <Briefcase />
                  Create a job
                </Link>
              </Button>
            ) : isJobSpecificView ? (
              <Button variant="outline" size="sm" onClick={handleViewAllCandidates}>
                <ArrowLeft />
                View all candidates
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to="/jobs">
                  <Briefcase />
                  Go to jobs
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="surface-panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-md font-semibold text-foreground">Pipeline</h2>
                <span className="tabular text-sm text-muted-foreground">
                  {filteredCandidates.length} of {candidates.length}
                </span>
              </div>
              {isJobSpecificView && (
                <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                  <Building2 className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{currentCompanyName}</span>
                </span>
              )}
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                <p className="text-md font-semibold text-foreground">Nothing matches this filter</p>
                <p className="max-w-[42ch] text-sm text-muted-foreground">
                  None of the {candidates.length} candidates loaded are in this stage.
                </p>
                <Button variant="outline" size="sm" onClick={() => setStatusFilter("all")}>
                  Show all candidates
                </Button>
              </div>
            ) : (
              <>
                {/* Desktop: a dense table. The arbitrary child selector caps the
                    height of Table's own scroll container so its sticky
                    headers have a scrollport to stick to. */}
                <div className="hidden md:block ">
                  <Table className="min-w-[900px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-10">
                          <Checkbox
                            checked={
                              selectedCandidates.length === filteredCandidates.length &&
                              filteredCandidates.length > 0
                            }
                            onCheckedChange={handleSelectAll}
                            aria-label="Select all candidates"
                          />
                        </TableHead>
                        <TableHead>Candidate</TableHead>
                        {!isJobSpecificView && <TableHead>Applied for</TableHead>}
                        <TableHead>Contact</TableHead>
                        <TableHead className="w-20 text-right">Score</TableHead>
                        <TableHead className="w-[150px]">Match</TableHead>
                        <TableHead className="w-[140px]">Verdict</TableHead>
                        <TableHead className="w-[120px]">Status</TableHead>
                        <TableHead className="w-[132px] text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCandidates.map((candidate) => {
                        const { raw, score, verdict } = readVote(candidate.vote);
                        const isSelected = selectedCandidates.includes(candidate.id);

                        return (
                          <TableRow key={candidate.id} data-state={isSelected ? "selected" : undefined}>
                            <TableCell>
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => handleToggleCandidate(candidate.id)}
                                aria-label={`Select ${candidate.name || "candidate"}`}
                              />
                            </TableCell>

                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar className="size-8">
                                  <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                                    {initialsOf(candidate.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-foreground">
                                    {candidate.name || "Unknown"}
                                  </div>
                                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{candidate.city || "N/A"}</span>
                                  </div>
                                </div>
                              </div>
                            </TableCell>

                            {!isJobSpecificView && (
                              <TableCell>
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-foreground">{candidate.job_profile}</div>
                                  <div className="truncate text-sm text-muted-foreground">
                                    {candidate.company_name}
                                  </div>
                                </div>
                              </TableCell>
                            )}

                            <TableCell>
                              <div className="min-w-0 text-sm text-muted-foreground">
                                <div className="truncate" title={candidate.email || undefined}>
                                  {candidate.email || "N/A"}
                                </div>
                                <div className="tabular truncate">{candidate.phone || "N/A"}</div>
                              </div>
                            </TableCell>

                            <TableCell className="text-right">
                              <span className="tabular font-semibold text-foreground">{raw || "N/A"}</span>
                              {score !== null && <span className="text-sm text-muted-foreground">/10</span>}
                            </TableCell>

                            <TableCell>
                              <RoleMatchProgress percentage={(score ?? 0) * 10} showValue={false} />
                            </TableCell>

                            <TableCell>
                              <CandidateRating vote={verdict} size="sm" showLabel />
                            </TableCell>

                            <TableCell>
                              <StatusBadge status={candidate.status || "new"} />
                            </TableCell>

                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button size="sm" variant="outline" onClick={() => setSelectedCandidate(candidate)}>
                                  View
                                </Button>
                                {candidate.cv_url && (
                                  <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Download resume for ${candidate.name || "candidate"}`}
                                    onClick={() =>
                                      downloadFile(candidate.cv_url, `${candidate.name || "resume"}.pdf`)
                                    }
                                  >
                                    <Download />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile: cards, so nothing has to be hidden or squashed. */}
                <div className="divide-hairline md:hidden">
                  {filteredCandidates.map((candidate) => (
                    <CandidateCard
                      key={candidate.id}
                      candidate={candidate}
                      selected={selectedCandidates.includes(candidate.id)}
                      showRole={!isJobSpecificView}
                      onToggle={() => handleToggleCandidate(candidate.id)}
                      onView={() => setSelectedCandidate(candidate)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* ================= Comparison results ============================= */}
      <Dialog open={showComparison} onOpenChange={setShowComparison}>
        <DialogContent className="max-h-[90vh] max-w-[min(95vw,1200px)] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface">
                <Scale className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle>Candidate comparison</DialogTitle>
                <DialogDescription>
                  AI ranking across {comparisonResults?.length || 0} selected candidates
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {comparisonResults && Array.isArray(comparisonResults) && comparisonResults.length > 0 ? (
            <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {comparisonResults.map((result: any, index: number) => {
                const originalCandidate = candidates.find((c) => c.id === result.id);
                const isTopRank = result.rank === 1;
                const isNotRecommended = result.recommendation?.toLowerCase().includes("not");

                return (
                  <div
                    key={index}
                    className={cn("flex flex-col rounded-lg border bg-card shadow-xs",
                      isTopRank ? "border-primary/40" : "border-border",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="size-9">
                          <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                            {initialsOf(result.name || originalCandidate?.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-foreground">
                            {result.name || originalCandidate?.name || "Unknown"}
                          </h3>
                          {originalCandidate?.email && (
                            <p className="truncate text-sm text-muted-foreground">{originalCandidate.email}</p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="tabular text-lg font-semibold text-foreground">
                          {result.overall_score}
                          <span className="text-sm font-normal text-muted-foreground">/10</span>
                        </div>
                        <span className="section-label">Score</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-2">
                      <Badge variant={isTopRank ? "brand" : "muted"} className="tabular">
                        Rank {result.rank}
                      </Badge>
                      {isTopRank && (
                        <Badge variant="brand">
                          <TrendingUp aria-hidden="true" />
                          Top match
                        </Badge>
                      )}
                    </div>

                    <div className="flex-1 space-y-4 px-4 py-4">
                      <section className="space-y-1.5">
                        <h4 className="section-label">Match analysis</h4>
                        <p className="max-w-[62ch] text-base leading-relaxed text-foreground">
                          {result.match_summary || "No analysis available"}
                        </p>
                      </section>

                      <section className="space-y-1.5">
                        <h4 className="section-label flex items-center gap-1.5 text-success">
                          <TrendingUp className="size-3.5" aria-hidden="true" />
                          Strengths
                        </h4>
                        {result.strengths?.length > 0 ? (
                          <ul className="space-y-1.5">
                            {result.strengths.map((strength: string, i: number) => (
                              <li key={i} className="flex gap-2 text-base leading-relaxed text-foreground">
                                <span
                                  className="mt-[0.4375rem] size-1.5 shrink-0 rounded-full bg-success"
                                  aria-hidden="true"
                                />
                                <span className="max-w-[62ch]">{strength}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">No strengths listed</p>
                        )}
                      </section>

                      <section className="space-y-1.5">
                        <h4 className="section-label flex items-center gap-1.5 text-destructive">
                          <TrendingDown className="size-3.5" aria-hidden="true" />
                          Areas for improvement
                        </h4>
                        {result.weaknesses?.length > 0 ? (
                          <ul className="space-y-1.5">
                            {result.weaknesses.map((weakness: string, i: number) => (
                              <li key={i} className="flex gap-2 text-base leading-relaxed text-foreground">
                                <span
                                  className="mt-[0.4375rem] size-1.5 shrink-0 rounded-full bg-destructive"
                                  aria-hidden="true"
                                />
                                <span className="max-w-[62ch]">{weakness}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">No weaknesses listed</p>
                        )}
                      </section>
                    </div>

                    <div className="space-y-1.5 border-t border-border px-4 py-3">
                      <h4 className="section-label">Recommendation</h4>
                      <p
                        className={cn("rounded-md border p-3 text-base leading-relaxed",
                          isNotRecommended
                            ? "border-destructive/25 bg-destructive-subtle text-destructive"
                            : isTopRank
                              ? "border-primary/25 bg-primary-subtle text-primary"
                              : "border-border bg-muted text-foreground",
                        )}
                      >
                        {result.recommendation || "Pending detailed review"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="flex size-10 items-center justify-center rounded-xl bg-surface">
                <Scale className="size-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-md font-semibold text-foreground">No comparison data</p>
                <p className="max-w-[42ch] text-sm text-muted-foreground">
                  The analysis came back empty. Select 2-10 candidates and run the comparison again.
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ================= Candidate detail ============================== */}
      <Sheet open={!!selectedCandidate} onOpenChange={() => setSelectedCandidate(null)}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
          {selectedCandidate && selectedVote && (
            <>
              {/* 1 — identity */}
              <div className="shrink-0 border-b border-border px-5 py-4 pr-14">
                <div className="flex items-start gap-3">
                  <Avatar className="size-11">
                    <AvatarFallback className="bg-primary-subtle text-base font-semibold text-primary">
                      {initialsOf(selectedCandidate.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <SheetTitle className="truncate text-lg">
                      {selectedCandidate.name || "Unknown Candidate"}
                    </SheetTitle>
                    <SheetDescription className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="flex min-w-0 items-center gap-1">
                        <MapPin className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{selectedCandidate.city || "Location not specified"}</span>
                      </span>
                      <span className="flex min-w-0 items-center gap-1">
                        <Briefcase className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {selectedCandidate.job_profile || "Unknown Role"}
                          {selectedCandidate.company_name ? ` · ${selectedCandidate.company_name}` : ""}
                        </span>
                      </span>
                    </SheetDescription>
                  </div>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <div className="space-y-6">
                  {/* 2 — verdict, score, status */}
                  <div className="overflow-hidden rounded-xl bg-card">
                    <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      <Fact label="Status">
                        <StatusBadge status={selectedCandidate.status || "new"} />
                      </Fact>
                      <Fact label="AI verdict">
                        <CandidateRating vote={selectedVote.verdict} showLabel />
                      </Fact>
                      <Fact label="AI score">
                        <span className="tabular text-xl font-semibold text-foreground">
                          {selectedVote.raw || "N/A"}
                        </span>
                        {selectedVote.score !== null && <span className="text-sm text-muted-foreground">/10</span>}
                      </Fact>
                    </div>
                    <div className="border-t border-border bg-surface px-4 py-3">
                      <p className="section-label">Role match</p>
                      <RoleMatchProgress percentage={(selectedVote.score ?? 0) * 10} className="mt-2 max-w-none" />
                    </div>
                  </div>

                  {/* 3 — contact */}
                  <section className="space-y-2">
                    <h3 className="section-label">Contact</h3>
                    <dl className="grid gap-2 sm:grid-cols-2">
                      <div className="flex min-w-0 items-center gap-2 text-base">
                        <Mail className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <dd className="min-w-0 break-all text-foreground">
                          {selectedCandidate.email || "Not provided"}
                        </dd>
                      </div>
                      <div className="flex min-w-0 items-center gap-2 text-base">
                        <Phone className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <dd className="tabular min-w-0 truncate text-foreground">
                          {selectedCandidate.phone || "Not provided"}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* 4 — structured analysis */}
                  <div className="space-y-6 border-t border-border pt-6">
                    <AnalysisBlock
                      label="AI summary"
                      icon={Sparkles}
                      text={selectedCandidate.summarize}
                      empty="No summary available"
                    />
                    {selectedCandidate.consideration && (
                      <AnalysisBlock
                        label="AI recommendation"
                        icon={ThumbsUp}
                        text={selectedCandidate.consideration}
                        empty="No recommendation available"
                        tone="success"
                      />
                    )}
                    <AnalysisBlock
                      label="Skills"
                      icon={Wrench}
                      text={selectedCandidate.skills}
                      empty="No skills listed"
                    />
                    <AnalysisBlock
                      label="Education"
                      icon={GraduationCap}
                      text={selectedCandidate.educational_details}
                      empty="No education details provided"
                    />
                    <AnalysisBlock
                      label="Work experience"
                      icon={Briefcase}
                      text={selectedCandidate.job_history}
                      empty="No work history provided"
                    />
                  </div>
                </div>
              </div>

              {/* 5 — actions */}
              <div className="flex shrink-0 flex-col gap-2 border-t border-border bg-surface px-5 py-3 sm:flex-row">
                <Button
                  className="sm:flex-1"
                  onClick={() => (window.location.href = `mailto:${selectedCandidate.email}`)}
                >
                  <Mail />
                  Send email
                </Button>
                {selectedCandidate.cv_url && (
                  <Button
                    variant="outline"
                    className="sm:flex-1"
                    onClick={() => window.open(selectedCandidate.cv_url, "_blank")}
                  >
                    <Download />
                    Download CV
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </DashboardLayout>
  );
}
