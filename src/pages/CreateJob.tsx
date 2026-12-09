import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Sparkles, Copy, Check, ArrowRight, ArrowLeft, Briefcase } from "lucide-react";

const STEPS = [
  { id: 1, label: "Role description" },
  { id: 2, label: "Requirements & screening" },
] as const;

export default function CreateJob() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [jobPrompt, setJobPrompt] = useState("");
  const [educationRequired, setEducationRequired] = useState("");
  const [locationType, setLocationType] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [rankingCriteria, setRankingCriteria] = useState("");
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);

  const generateShortId = () => {
    return Math.random().toString(36).substring(2, 8);
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobPrompt.trim()) {
      toast.error("Please enter job details");
      return;
    }
    setStep(2);
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { data: profile } = await (supabase as any)
        .from("hr_profiles")
        .select("company_name")
        .eq("id", user.id)
        .single();

      const companyName = profile?.company_name || "Company";

      const response = await fetch(
        "https://n8n.srv898271.hstgr.cloud/webhook/12476c6f-1a18-4c55-ba77-4637fb441355",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            job_prompt: jobPrompt,
            hr_user_id: user.id,
            company_name: companyName,
            education_required: educationRequired,
            location_type: locationType,
            expected_salary: expectedSalary,
            ranking_criteria: rankingCriteria,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create job listing");
      }

      const webhookData = await response.json();

      const shortId = generateShortId();
      const { error: shortlinkError } = await (supabase as any)
        .from("shortlinks")
        .insert({
          id: shortId,
          job_listing_id: webhookData.id,
        });

      if (shortlinkError) throw shortlinkError;

      const link = `${window.location.origin}/apply?id=${webhookData.id}`;
      setShareLink(link);

      toast.success("Job form created successfully!");
      setJobPrompt("");
      setEducationRequired("");
      setLocationType("");
      setExpectedSalary("");
      setRankingCriteria("");
      setStep(1);
    } catch (error: any) {
      console.error("Error creating job:", error);
      toast.error(error.message || "Failed to create job form");
    } finally {
      setLoading(false);
    }
  };

  const handleEnhanceWithAI = async () => {
    if (!user || !jobPrompt.trim()) {
      toast.error("Please enter job details first");
      return;
    }

    setEnhancing(true);
    try {
      const { data: profile } = await (supabase as any)
        .from("hr_profiles")
        .select("company_name")
        .eq("id", user.id)
        .single();

      const companyName = profile?.company_name || "Company";

      const response = await fetch(
        "https://n8n.srv898271.hstgr.cloud/webhook/enhance_jd",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            job_description: jobPrompt,
            company_name: companyName,
            hr_user_id: user.id,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to enhance job description");
      }

      const data = await response.json();
      const enhancedText = Array.isArray(data) ? data[0]?.enhanced_jd : data.enhanced_jd;
      setJobPrompt(enhancedText || jobPrompt);
      toast.success("Job description enhanced successfully!");
    } catch (error: any) {
      console.error("Error enhancing job description:", error);
      toast.error(error.message || "Failed to enhance job description");
    } finally {
      setEnhancing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardLayout
      title="Create job application form"
      description="Describe the role once — we generate the structured form and a link to share."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/jobs">
            <Briefcase />
            View jobs
          </Link>
        </Button>
      }
    >
      {/* Forms read best in a single narrow column. */}
      <div className="mx-auto w-full max-w-[44rem] space-y-6">
        {shareLink && (
          <div className="rounded-xl bg-success-subtle p-4">
            <div className="flex items-center gap-2">
              <Check className="size-4 text-success" aria-hidden="true" />
              <p className="text-base font-semibold text-foreground">Your job form is ready</p>
            </div>
            <div className="mt-3 space-y-2">
              <Label htmlFor="share-link" className="section-label">
                Candidate link
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input id="share-link" type="text" value={shareLink} readOnly className="font-mono text-sm" />
                <Button type="button" variant="outline" onClick={copyToClipboard} className="shrink-0 bg-card">
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Share this link with candidates to collect applications. It also appears under Jobs.
              </p>
            </div>
          </div>
        )}

        {/* Step indicator — two short steps, so show both at once. */}
        <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {STEPS.map((s, i) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <li key={s.id} className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full border text-2xs font-semibold tabular",
                      active && "border-primary/25 bg-primary-subtle text-primary",
                      done && "border-border bg-muted text-muted-foreground",
                      !active && !done && "border-border bg-card text-muted-foreground",
                    )}
                    aria-hidden="true"
                  >
                    {s.id}
                  </span>
                  <span className={cn("text-sm", active ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && <span className="hidden h-px w-8 bg-border sm:block" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>

        {step === 1 ? (
          <form onSubmit={handleNext}>
            <Card>
              <CardHeader>
                <CardTitle>Describe the role</CardTitle>
                <CardDescription>
                  Paste or write the job description. The more specific it is, the better the generated form and
                  resume ranking will be.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="job-details">Job details</Label>
                  <Textarea
                    id="job-details"
                    placeholder="E.g., We're looking for a Senior Software Engineer with 5+ years of experience in React, Node.js, and AWS. The role involves leading development of our main product platform..."
                    value={jobPrompt}
                    onChange={(e) => setJobPrompt(e.target.value)}
                    required
                    className="min-h-[220px] resize-y"
                  />
                  <p className="text-sm text-muted-foreground">
                    Include responsibilities, must-have skills and seniority. "Enhance with AI" rewrites what you
                    typed into a fuller description you can still edit.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" disabled={enhancing} onClick={handleEnhanceWithAI}>
                  {enhancing ? (
                    <>
                      <span
                        className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden="true"
                      />
                      Enhancing…
                    </>
                  ) : (
                    <>
                      <Sparkles />
                      Enhance with AI
                    </>
                  )}
                </Button>
                <Button type="submit" disabled={enhancing}>
                  Next
                  <ArrowRight />
                </Button>
              </CardFooter>
            </Card>
          </form>
        ) : (
          <form onSubmit={handleCreateForm}>
            <Card>
              <CardHeader>
                <CardTitle>Requirements & screening</CardTitle>
                <CardDescription>
                  These fields shape the candidate form and tell the AI how to rank the resumes it receives.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <p className="section-label">Role requirements</p>

                <div className="space-y-2">
                  <Label htmlFor="education">Education required</Label>
                  <Input
                    id="education"
                    placeholder="E.g., Bachelor's degree in Computer Science or equivalent"
                    value={educationRequired}
                    onChange={(e) => setEducationRequired(e.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location type</Label>
                    <Select value={locationType} onValueChange={setLocationType} required>
                      <SelectTrigger id="location">
                        <SelectValue placeholder="Select location type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="onsite">Onsite</SelectItem>
                        <SelectItem value="remote">Remote</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="salary">
                      Expected salary <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="salary"
                      placeholder="E.g., $80,000 - $120,000 per year"
                      value={expectedSalary}
                      onChange={(e) => setExpectedSalary(e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground">Shown to candidates as a range, not an exact figure.</p>
                  </div>
                </div>
              </CardContent>

              <CardContent className="space-y-5 border-t border-border pt-5">
                <p className="section-label">AI screening</p>

                <div className="space-y-2">
                  <Label htmlFor="ranking-criteria">Resume ranking criteria</Label>
                  <Textarea
                    id="ranking-criteria"
                    placeholder="E.g., Prioritize candidates with 3+ years React experience, strong communication skills, and previous startup experience. Give higher scores to those with AWS certifications..."
                    value={rankingCriteria}
                    onChange={(e) => setRankingCriteria(e.target.value)}
                    className="min-h-[120px] resize-y"
                  />
                  <p className="text-sm text-muted-foreground">
                    Describe how you want the AI to rank and evaluate resumes for this position.
                  </p>
                </div>
              </CardContent>

              <CardFooter className="flex-wrap justify-between gap-2">
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft />
                  Back
                </Button>

                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <span
                        className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden="true"
                      />
                      Creating form…
                    </>
                  ) : (
                    <>
                      <Sparkles />
                      Generate application form
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
