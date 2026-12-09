import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {supabase} from "@/integrations/supabase/client";
import {useAuth} from "@/hooks/useAuth";
import {DashboardLayout} from "@/components/DashboardLayout";
import {StatusBadge} from "@/components/StatusBadge";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Button} from "@/components/ui/button";
import {Badge} from "@/components/ui/badge";
import {Skeleton} from "@/components/ui/skeleton";
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {ScrollArea} from "@/components/ui/scroll-area";
import {toast} from "sonner";
import {AlertCircle, Briefcase, Download, ExternalLink, FileText, Plus, RotateCcw, Users} from "lucide-react";

interface JobListing {
    id: string;
    job_id: string;
    job_profile: string;
    company_name: string;
    status: string;
    created_at: string;
}

interface Candidate {
    id: string;
    name: string;
    email: string;
    cv_url: string;
    job_id: string;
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

const formatDate = (value: string) => {
    if(!value) return "—";
    const date = new Date(value);
    if(Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {month: "short", day: "numeric", year: "numeric"});
};

export default function Jobs () {
    const {user} = useAuth();
    const [jobs, setJobs] = useState<JobListing[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [updatingJobIds, setUpdatingJobIds] = useState<string[]>([]);
    const [selectedJobForResumes, setSelectedJobForResumes] = useState<JobListing | null>(null);
    const [jobCandidates, setJobCandidates] = useState<Candidate[]>([]);
    const [loadingCandidates, setLoadingCandidates] = useState(false);

    useEffect(() => {
        if(user?.id) {
            fetchJobs();
        }
    }, [user?.id]);

    const fetchJobs = async () => {
        setLoading(true);
        try {
            const {data, error} = await (supabase as any)
                .from("job_listings")
                .select("*")
                .eq("hr_user_id", user.id)
                .order("created_at", {ascending: false});

            if(error) throw error;
            setJobs(data || []);
            setLoadError(false);
        } catch(error: any) {
            console.error("Error fetching jobs:", error);
            setLoadError(true);
            toast.error("Failed to load jobs");
        } finally {
            setLoading(false);
        }
    };

    const fetchJobCandidates = async (job: JobListing) => {
        setSelectedJobForResumes(job);
        setLoadingCandidates(true);
        try {
            // Fetch from applicants table which has the cv_url
            const {data, error} = await (supabase as any)
                .from("applicants")
                .select("id, name, email, cv_url, job_id")
                .eq("job_id", job.job_id);

            if(error) throw error;
            setJobCandidates(data || []);
        } catch(error: any) {
            console.error("Error fetching candidates:", error);
            toast.error("Failed to load candidates");
        } finally {
            setLoadingCandidates(false);
        }
    };

    const toggleJobStatus = async (job: JobListing) => {
        if(updatingJobIds.includes(job.id)) return;
        setUpdatingJobIds((s) => [...s, job.id]);
        try {
            const newStatus = job.status === "Active" ? "Closed" : "Active";
            const {error} = await (supabase as any)
                .from("job_listings")
                .update({status: newStatus})
                .eq("id", job.id);
            if(error) throw error;
            toast.success(`Job ${newStatus === "Active" ? "reopened" : "closed"} successfully`);
            await fetchJobs();
        } catch(err: any) {
            console.error("Error updating job status:", err);
            toast.error(err?.message || "Failed to update job status");
        } finally {
            setUpdatingJobIds((s) => s.filter((id) => id !== job.id));
        }
    };

    /** Per-row controls, shared by the desktop table and the mobile card list. */
    const rowActions = (job: JobListing) => {
        const busy = updatingJobIds.includes(job.id);
        return (
            <>
                <Button asChild variant="outline" size="sm">
                    <Link to={`/candidates?jobId=${encodeURIComponent(job.job_id)}`}>
                        <Users />
                        Candidates
                    </Link>
                </Button>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Download CVs for ${job.job_profile}`}
                    title="Download CVs"
                    onClick={() => fetchJobCandidates(job)}
                >
                    <Download />
                </Button>
                <Button asChild variant="ghost" size="icon-sm" aria-label={`Preview application form for ${job.job_profile}`} title="Preview form">
                    <a href={`/apply?id=${job.id}`} target="_blank" rel="noreferrer">
                        <ExternalLink />
                    </a>
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    className={job.status === "Active" ? "text-destructive hover:bg-destructive-subtle hover:text-destructive" : undefined}
                    onClick={() => toggleJobStatus(job)}
                >
                    {busy ? "Saving…" : job.status === "Active" ? "Close" : "Reopen"}
                </Button>
            </>
        );
    };

    const showEmpty = !loading && !loadError && jobs.length === 0;
    const showData = !loading && !loadError && jobs.length > 0;

    return (
        <DashboardLayout
            title="Jobs"
            description="Openings you've created and shared with candidates."
            actions={
                <>
                    <Button variant="outline" size="sm" onClick={fetchJobs} disabled={loading}>
                        <RotateCcw />
                        Refresh
                    </Button>
                    <Button asChild size="sm">
                        <Link to="/">
                            <Plus />
                            New job form
                        </Link>
                    </Button>
                </>
            }
        >
            <div className="surface-panel overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                        <h2 className="section-label">Openings</h2>
                        {showData && (
                            <Badge variant="muted" className="tabular">{jobs.length}</Badge>
                        )}
                    </div>

                    {loading && (
                        <div className="divide-hairline" aria-busy="true">
                            {Array.from({length: 5}).map((_, i) => (
                                <div key={i} className="flex items-center gap-4 px-4 py-3.5">
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <Skeleton className="h-3.5 w-48 max-w-full" />
                                        <Skeleton className="h-3 w-28" />
                                    </div>
                                    <Skeleton className="hidden h-3.5 w-24 sm:block" />
                                    <Skeleton className="h-5 w-16 shrink-0" />
                                    <Skeleton className="hidden h-8 w-40 shrink-0 md:block" />
                                </div>
                            ))}
                        </div>
                    )}

                    {loadError && !loading && (
                        <div className="flex flex-col items-start gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-2.5">
                                <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                                <div>
                                    <p className="text-base font-medium text-foreground">Couldn't load your jobs</p>
                                    <p className="text-sm text-muted-foreground">The request failed. Check your connection and try again.</p>
                                </div>
                            </div>
                            <Button variant="outline" size="sm" onClick={fetchJobs}>
                                <RotateCcw />
                                Retry
                            </Button>
                        </div>
                    )}

                    {showEmpty && (
                        <div className="p-4">
                            <div className="empty-state">
                                <span className="flex size-10 items-center justify-center rounded-xl bg-surface">
                                    <Briefcase className="size-4 text-muted-foreground" aria-hidden="true" />
                                </span>
                                <div className="space-y-1">
                                    <p className="text-md font-semibold text-foreground">No jobs yet</p>
                                    <p className="text-sm text-muted-foreground">
                                        Create an application form and we'll generate a shareable link for candidates.
                                    </p>
                                </div>
                                <Button asChild size="sm">
                                    <Link to="/">
                                        <Plus />
                                        Create your first job form
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Desktop: dense table. */}
                    {showData && (
                        <div className="hidden md:block">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-surface">
                                        <TableHead>Role</TableHead>
                                        <TableHead className="hidden lg:table-cell">Job ID</TableHead>
                                        <TableHead className="hidden xl:table-cell">Company</TableHead>
                                        <TableHead className="hidden lg:table-cell">Created</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {jobs.map((job) => (
                                        <TableRow key={job.id}>
                                            <TableCell className="max-w-[18rem]">
                                                <div className="truncate font-medium text-foreground">{job.job_profile}</div>
                                                <div className="truncate text-sm text-muted-foreground lg:hidden">{job.job_id}</div>
                                            </TableCell>
                                            <TableCell className="hidden font-mono text-sm text-muted-foreground lg:table-cell">{job.job_id}</TableCell>
                                            <TableCell className="hidden max-w-[12rem] truncate text-muted-foreground xl:table-cell">{job.company_name}</TableCell>
                                            <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell tabular">{formatDate(job.created_at)}</TableCell>
                                            <TableCell>
                                                <StatusBadge status={job.status} />
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-end gap-1">
                                                    {rowActions(job)}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {/* Mobile: card list — a squashed table is worse than no table. */}
                    {showData && (
                        <ul className="divide-hairline md:hidden">
                            {jobs.map((job) => (
                                <li key={job.id} className="space-y-3 px-4 py-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">{job.job_profile}</p>
                                            <p className="truncate text-sm text-muted-foreground">
                                                {job.company_name} · <span className="font-mono">{job.job_id}</span>
                                            </p>
                                        </div>
                                        <StatusBadge status={job.status} />
                                    </div>
                                    <p className="text-sm text-muted-foreground tabular">Created {formatDate(job.created_at)}</p>
                                    <div className="flex flex-wrap items-center gap-1">
                                        {rowActions(job)}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
            </div>

            {/* Download CVs Dialog */}
            <Dialog open={!!selectedJobForResumes} onOpenChange={() => setSelectedJobForResumes(null)}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
                            Download resumes
                        </DialogTitle>
                        <DialogDescription>
                            Applicants for {selectedJobForResumes?.job_profile}
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="-mx-1 max-h-[400px] px-1">
                        {loadingCandidates ? (
                            <div className="divide-hairline" aria-busy="true">
                                {Array.from({length: 4}).map((_, i) => (
                                    <div key={i} className="flex items-center justify-between gap-3 py-3">
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <Skeleton className="h-3.5 w-32" />
                                            <Skeleton className="h-3 w-44 max-w-full" />
                                        </div>
                                        <Skeleton className="h-8 w-24 shrink-0" />
                                    </div>
                                ))}
                            </div>
                        ) : jobCandidates.length === 0 ? (
                            <div className="empty-state">
                                <span className="flex size-10 items-center justify-center rounded-xl bg-surface">
                                    <Users className="size-4 text-muted-foreground" aria-hidden="true" />
                                </span>
                                <div className="space-y-1">
                                    <p className="text-md font-semibold text-foreground">No applicants yet</p>
                                    <p className="text-sm text-muted-foreground">Share the application link and resumes will show up here.</p>
                                </div>
                            </div>
                        ) : (
                            <ul className="divide-hairline">
                                {jobCandidates.map((candidate) => (
                                    <li key={candidate.id} className="flex items-center justify-between gap-3 py-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-foreground">{candidate.name || "Unknown"}</p>
                                            <p className="truncate text-sm text-muted-foreground">{candidate.email || "No email"}</p>
                                        </div>
                                        {candidate.cv_url ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="shrink-0"
                                                onClick={() => downloadFile(candidate.cv_url, `${candidate.name || 'resume'}.pdf`)}
                                            >
                                                <Download />
                                                Download
                                            </Button>
                                        ) : (
                                            <span className="shrink-0 text-sm text-muted-foreground">No CV</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        </DashboardLayout>
    );
}
