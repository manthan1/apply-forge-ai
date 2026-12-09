import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  GraduationCap,
  Hash,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { BrandHeader } from "@/components/BrandHeader";

interface JobListing {
  id: string;
  job_id: string;
  job_profile: string;
  job_description: string;
  company_name: string;
  status: string;
  education_required?: string;
  location_type?: string;
  expected_salary?: string;
  ranking_criteria?: string;
}

/** Shared shell for every state of this page: header, capped measure, footer. */
function ApplyShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <BrandHeader />
      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto w-full max-w-[640px]">{children}</div>
      </main>
      <Footer />
    </div>
  );
}

/** Centered single-message card used by the not-found / closed / submitted states. */
function NoticeCard({
  icon,
  tone,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  tone: "success" | "warning" | "danger";
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  const toneRing = {
    success: "border-success/25 bg-success-subtle text-success",
    warning: "border-warning/25 bg-warning-subtle text-warning",
    danger: "border-destructive/25 bg-destructive-subtle text-destructive",
  }[tone];

  return (
    <Card className="animate-fade-up">
      <CardContent className="p-6 text-center sm:p-8">
        <span className={`mx-auto mb-4 flex size-11 items-center justify-center rounded-lg border ${toneRing}`}>
          {icon}
        </span>
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-base text-muted-foreground">{description}</p>
        {children}
      </CardContent>
    </Card>
  );
}

/** Numbered section wrapper so the form reads as discrete, completable steps. */
function FormSection({
  step,
  title,
  description,
  complete,
  children,
}: {
  step: number;
  title: string;
  description: string;
  complete: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border px-5 py-5 first:border-t-0 sm:px-6">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular ${
            complete ? "border-success/25 bg-success-subtle text-success" : "border-border bg-surface text-muted-foreground"
          }`}
          aria-hidden="true"
        >
          {complete ? <CheckCircle2 className="size-3.5" /> : step}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-md font-semibold text-foreground">{title}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-4 space-y-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

function MetaItem({
  icon,
  label,
  value,
  capitalize,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5 px-4 py-3">
      <span className="mt-px text-muted-foreground" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="section-label">{label}</p>
        <p className={`mt-0.5 break-words text-base font-medium text-foreground${capitalize ? " capitalize" : ""}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Apply() {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get("id");

  const [job, setJob] = useState<JobListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    cvFile: null as File | null,
  });

  useEffect(() => {
    const fetchJob = async () => {
      if (!jobId) {
        setLoading(false);
        return;
      }

      try {
        let { data, error } = await (supabase as any)
          .from("job_listings")
          .select("*")
          .eq("id", jobId)
          .single();

        if (error) {
          const { data: shortlink } = await (supabase as any)
            .from("shortlinks")
            .select("job_listing_id")
            .eq("id", jobId)
            .single();

          if (shortlink) {
            const response = await (supabase as any)
              .from("job_listings")
              .select("*")
              .eq("id", shortlink.job_listing_id)
              .single();

            data = response.data;
            error = response.error;
          }
        }

        if (error) throw error;
        setJob(data);
      } catch (error) {
        console.error("Error fetching job:", error);
        toast.error("Job not found");
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [jobId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !formData.cvFile) return;

    setSubmitting(true);
    try {
      const fileExt = formData.cvFile.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${job.job_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, formData.cvFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("resumes")
        .getPublicUrl(filePath);

      const { error: insertError } = await (supabase as any)
        .from("applicants")
        .insert({
          job_id: job.job_id,
          name: formData.name,
          email: formData.email,
          cv_url: publicUrl,
        });

      if (insertError) throw insertError;

      // ---------------------------------------------------------------
      // The application is saved at this point: the resume is in storage
      // and the applicants row is committed. Everything below is the AI
      // screening pass, which is the recruiter's concern, not the
      // applicant's — so it must NOT gate the confirmation screen.
      //
      // This webhook holds its HTTP connection open until the whole LLM
      // analysis finishes (minutes), so awaiting it left applicants
      // staring at "Submitting…" long after their application was safely
      // stored. We dispatch it and return immediately instead.
      //
      // Caveat: an un-awaited request can be cut short if the applicant
      // closes the tab right away. No application is lost when that
      // happens — only the analysis, which is re-runnable from the
      // dashboard. The durable fix is to set this n8n webhook to respond
      // immediately and run its analysis asynchronously.
      // ---------------------------------------------------------------
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("cv_url", publicUrl);
      formDataToSend.append("job_id", job.job_id);
      formDataToSend.append("company_name", job.company_name);
      formDataToSend.append("job_profile", job.job_profile);
      formDataToSend.append("job_description", job.job_description);
      formDataToSend.append("ranking_criteria", job.ranking_criteria || "");
      formDataToSend.append("cv", formData.cvFile);

      void fetch("https://n8n.srv898271.hstgr.cloud/webhook/HR_resume_analyzer", {
        method: "POST",
        body: formDataToSend,
      }).catch((analysisError) => {
        // Swallowed deliberately: the applicant has already been told they
        // are done, and telling them an internal screening step failed
        // would be both confusing and untrue of their application.
        console.error("Resume analysis webhook failed to dispatch:", analysisError);
      });

      setSubmitted(true);
      toast.success("Application submitted successfully!");
    } catch (error: any) {
      console.error("Error submitting application:", error);
      toast.error(error.message || "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <ApplyShell>
        <div className="space-y-4" aria-busy="true" aria-label="Loading job details">
          <Card>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2.5 p-5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-4 p-5">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>
      </ApplyShell>
    );
  }

  if (!job) {
    return (
      <ApplyShell>
        <NoticeCard
          tone="danger"
          icon={<AlertCircle className="size-5" />}
          title="This job isn't available"
          description="The job listing you're looking for doesn't exist or has been removed. Check the link you were sent, or ask the recruiter for an up-to-date one."
        />
      </ApplyShell>
    );
  }

  if (job.status === "Closed") {
    return (
      <ApplyShell>
        <NoticeCard
          tone="warning"
          icon={<AlertCircle className="size-5" />}
          title="Position closed"
          description="This job is no longer accepting applications."
        >
          <div className="mt-5 rounded-xl bg-surface px-4 py-3 text-left">
            <p className="section-label">Role</p>
            <p className="mt-0.5 text-base font-medium text-foreground">{job.job_profile}</p>
            <p className="mt-1 text-sm text-muted-foreground">{job.company_name}</p>
          </div>
        </NoticeCard>
      </ApplyShell>
    );
  }

  if (submitted) {
    return (
      <ApplyShell>
        <NoticeCard
          tone="success"
          icon={<CheckCircle2 className="size-5" />}
          title="Application received"
          description={`Thanks${formData.name ? `, ${formData.name.split(" ")[0]}` : ""} — your application for ${job.job_profile} at ${job.company_name} is in. Nothing more is needed from you right now.`}
        >
          <div className="mt-6 space-y-4 text-left">
            <dl className="divide-hairline overflow-hidden rounded-xl bg-surface">
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-sm text-muted-foreground">Role</dt>
                <dd className="truncate text-base font-medium text-foreground">{job.job_profile}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-sm text-muted-foreground">Reference</dt>
                <dd className="tabular truncate text-base font-medium text-foreground">{job.job_id}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-sm text-muted-foreground">Confirmation to</dt>
                <dd className="truncate text-base font-medium text-foreground">{formData.email}</dd>
              </div>
              {formData.cvFile && (
                <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <dt className="text-sm text-muted-foreground">Resume</dt>
                  <dd className="truncate text-base font-medium text-foreground">{formData.cvFile.name}</dd>
                </div>
              )}
            </dl>

            <div className="rounded-xl bg-card p-4">
              <p className="section-label">What happens next</p>
              <ol className="mt-3 space-y-3">
                {[
                  "Our AI reads your resume and matches it against the role.",
                  "The hiring team reviews your profile.",
                  "You'll hear back within 5 business days.",
                ].map((item, index) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      className="mt-px flex size-5 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-2xs font-semibold tabular text-primary"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <span className="text-base text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ol>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              You can close this page now. Keep reference{" "}
              <span className="tabular font-medium text-foreground">{job.job_id}</span> if you need to follow up.
            </p>
          </div>
        </NoticeCard>
      </ApplyShell>
    );
  }

  const detailsComplete = formData.name.trim().length > 0 && formData.email.trim().length > 0;
  const resumeComplete = Boolean(formData.cvFile);
  const completedSteps = [detailsComplete, resumeComplete].filter(Boolean).length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type !== "application/pdf") {
      toast.error("Please upload a PDF file");
      setFileError("That file isn't a PDF. Please choose a PDF version of your resume.");
      e.target.value = "";
      setFormData((prev) => ({ ...prev, cvFile: null }));
      return;
    }
    setFileError(null);
    setFormData((prev) => ({ ...prev, cvFile: file || null }));
  };

  const clearFile = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFileError(null);
    setFormData((prev) => ({ ...prev, cvFile: null }));
  };

  return (
    <ApplyShell>
      <div className="space-y-4">
        {/* ---- Role summary ------------------------------------------------ */}
        <Card>
          <CardHeader className="gap-2 p-5 pb-4">
            <div className="flex items-start gap-3">
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-muted-foreground"
                aria-hidden="true"
              >
                <Briefcase className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="section-label">Now hiring</p>
                <CardTitle className="mt-1 text-2xl">{job.job_profile}</CardTitle>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="size-3.5" />
                    {job.company_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Hash className="size-3.5" />
                    <span className="tabular">{job.job_id}</span>
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>

          {(job.education_required || job.location_type || job.expected_salary) && (
            <div className="grid grid-cols-1 border-t border-border sm:grid-cols-3 sm:divide-x sm:divide-border [&>*+*]:border-t [&>*+*]:border-border sm:[&>*+*]:border-t-0">
              {job.education_required && (
                <MetaItem icon={<GraduationCap className="size-4" />} label="Education" value={job.education_required} />
              )}
              {job.location_type && (
                <MetaItem icon={<MapPin className="size-4" />} label="Location" value={job.location_type} capitalize />
              )}
              {job.expected_salary && (
                <MetaItem icon={<Wallet className="size-4" />} label="Salary" value={job.expected_salary} />
              )}
            </div>
          )}
        </Card>

        {/* ---- Role description ------------------------------------------- */}
        <Card>
          <CardHeader className="p-5 pb-3">
            <CardTitle>About the role</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <p className="whitespace-pre-wrap text-base leading-relaxed text-muted-foreground">
              {job.job_description}
            </p>
          </CardContent>
        </Card>

        {/* ---- Application form ------------------------------------------- */}
        <Card>
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <CardTitle>Apply for this position</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Takes about two minutes.</p>
            </div>
            <Badge variant={completedSteps === 2 ? "success" : "muted"} className="shrink-0 tabular">
              {completedSteps}/2 done
            </Badge>
          </div>

          <div
            className="flex h-1 gap-1 px-5 pt-4 sm:px-6"
            role="progressbar"
            aria-valuenow={completedSteps}
            aria-valuemin={0}
            aria-valuemax={2}
            aria-label="Application progress"
          >
            <span className={`h-1 flex-1 rounded-full ${detailsComplete ? "bg-primary" : "bg-muted"}`} />
            <span className={`h-1 flex-1 rounded-full ${resumeComplete ? "bg-primary" : "bg-muted"}`} />
          </div>

          <form onSubmit={handleSubmit}>
            <FormSection
              step={1}
              title="Your details"
              description="So the hiring team knows who to reply to."
              complete={detailsComplete}
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">
                  Full name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Jane Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="h-11 sm:h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">
                  Email address <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="jane@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  aria-describedby="email-hint"
                  className="h-11 sm:h-10"
                />
                <p id="email-hint" className="text-sm text-muted-foreground">
                  We'll send your confirmation and any updates here.
                </p>
              </div>
            </FormSection>

            <FormSection
              step={2}
              title="Your resume"
              description="A PDF export of your current CV works best."
              complete={resumeComplete}
            >
              <div className="space-y-1.5">
                <Label htmlFor="cv">
                  Resume / CV <span className="text-destructive">*</span>
                </Label>

                {formData.cvFile ? (
                  <div className="flex items-center gap-3 rounded-xl bg-success-subtle px-3 py-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-success/25 bg-card text-success">
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-medium text-foreground">{formData.cvFile.name}</p>
                      <p className="tabular text-sm text-muted-foreground">
                        PDF · {(formData.cvFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove selected resume"
                      onClick={clearFile}
                      disabled={submitting}
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <div
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-7 text-center transition-colors duration-150 has-[input:hover]:border-border-strong has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring/25 ${
                      fileError ? "border-destructive bg-destructive-subtle" : "border-border-strong bg-surface"
                    }`}
                  >
                    <Input
                      ref={fileInputRef}
                      id="cv"
                      name="cv"
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      required
                      aria-invalid={fileError ? true : undefined}
                      aria-describedby="cv-hint"
                      className="absolute inset-0 size-full cursor-pointer rounded-md border-0 p-0 text-transparent opacity-0 shadow-none file:cursor-pointer"
                    />
                    <span
                      className="flex size-9 items-center justify-center rounded-xl bg-card text-muted-foreground"
                      aria-hidden="true"
                    >
                      <UploadCloud className="size-4" />
                    </span>
                    <span className="text-base font-medium text-foreground">Choose your resume</span>
                    <span className="text-sm text-muted-foreground">Tap to browse, or drop a file here</span>
                  </div>
                )}

                {fileError ? (
                  <p className="flex items-start gap-1.5 text-sm font-medium text-destructive" role="alert">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                    {fileError}
                  </p>
                ) : (
                  <p id="cv-hint" className="text-sm text-muted-foreground">
                    PDF only · up to 10MB
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-surface px-3 py-2.5">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">AI-assisted screening.</span> Your resume is analysed
                  automatically to match your skills and experience against this role. A person reviews the result.
                </p>
              </div>
            </FormSection>

            <div className="border-t border-border bg-surface/60 px-5 py-5 sm:px-6">
              <Button
                type="submit"
                disabled={submitting || !formData.cvFile}
                size="lg"
                className="h-11 w-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Submitting application…
                  </>
                ) : (
                  "Submit application"
                )}
              </Button>
              <p className="mt-3 flex items-start justify-center gap-1.5 text-sm text-muted-foreground">
                <Lock className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                <span>
                  By submitting, you agree to your data being processed for recruitment purposes.
                </span>
              </p>
            </div>
          </form>
        </Card>
      </div>
    </ApplyShell>
  );
}
