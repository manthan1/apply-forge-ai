import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Footer } from "@/components/Footer";
import { BrandHeader } from "@/components/BrandHeader";

type Mode = "signin" | "signup";

/** Inline, non-toast surface for auth errors and confirmations. */
function AuthNotice({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${
        isError
          ? "border-destructive/25 bg-destructive-subtle text-destructive"
          : "border-success/25 bg-success-subtle text-success"
      }`}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
      )}
      <span className="font-medium">{children}</span>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  minLength,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        name={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder="••••••••"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={minLength}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="h-10 pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>("signin");
  const [authError, setAuthError] = useState<string | null>(null);
  const [signUpNotice, setSignUpNotice] = useState<string | null>(null);

  const [signUpData, setSignUpData] = useState({
    email: "",
    password: "",
    companyName: "",
  });

  const [signInData, setSignInData] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setAuthError(null);
    setSignUpNotice(null);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    setSignUpNotice(null);

    try {
      const { error } = await supabase.auth.signUp({
        email: signUpData.email,
        password: signUpData.password,
        options: {
          data: {
            company_name: signUpData.companyName,
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (error) throw error;

      toast.success("Account created successfully! Please check your email to verify your account.");
      setSignUpNotice("Account created. Check your email to verify it, then sign in.");
      setSignUpData({ email: "", password: "", companyName: "" });
    } catch (error: any) {
      setAuthError(error.message || "Failed to sign up");
      toast.error(error.message || "Failed to sign up");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: signInData.email,
        password: signInData.password,
      });

      if (error) throw error;

      toast.success("Signed in successfully!");
      navigate("/");
    } catch (error: any) {
      setAuthError(error.message || "Failed to sign in");
      toast.error(error.message || "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

  const isSignIn = mode === "signin";

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <BrandHeader
        actions={
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {isSignIn ? "New here?" : "Already registered?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(isSignIn ? "signup" : "signin")}
              className="rounded font-medium text-primary transition-colors duration-150 hover:text-primary-hover"
            >
              {isSignIn ? "Create an account" : "Sign in"}
            </button>
          </span>
        }
      />

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[400px]">
          <div className="mb-5 text-center">
            <h1 className="text-xl font-semibold tracking-[-0.015em] text-foreground">
              {isSignIn ? "Sign in to the HR portal" : "Create your HR portal account"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isSignIn
                ? "Manage job listings, applications and candidates."
                : "Set up your company workspace in a minute."}
            </p>
          </div>

          <Card>
            <CardContent className="p-5">
              {/* --- Mode switch ------------------------------------------- */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-surface p-1"
              >
                {(["signin", "signup"] as const).map((value) => {
                  const active = mode === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(value)}
                      className={`h-8 rounded-sm text-sm font-medium transition-colors duration-150 ${
                        active
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {value === "signin" ? "Sign in" : "Sign up"}
                    </button>
                  );
                })}
              </div>

              {authError && (
                <div className="mb-4">
                  <AuthNotice tone="error">{authError}</AuthNotice>
                </div>
              )}
              {signUpNotice && !authError && (
                <div className="mb-4">
                  <AuthNotice tone="success">{signUpNotice}</AuthNotice>
                </div>
              )}

              {isSignIn ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signin-email">Email address</Label>
                    <Input
                      id="signin-email"
                      name="signin-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="hr@company.com"
                      value={signInData.email}
                      onChange={(e) => setSignInData({ ...signInData, email: e.target.value })}
                      required
                      aria-invalid={authError ? true : undefined}
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signin-password">Password</Label>
                    <PasswordInput
                      id="signin-password"
                      autoComplete="current-password"
                      value={signInData.password}
                      onChange={(value) => setSignInData({ ...signInData, password: value })}
                      invalid={Boolean(authError)}
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="h-10 w-full">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Signing in…
                      </>
                    ) : (
                      "Sign in"
                    )}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-company">Company name</Label>
                    <Input
                      id="signup-company"
                      name="signup-company"
                      type="text"
                      autoComplete="organization"
                      placeholder="Acme Corporation"
                      value={signUpData.companyName}
                      onChange={(e) => setSignUpData({ ...signUpData, companyName: e.target.value })}
                      required
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Work email</Label>
                    <Input
                      id="signup-email"
                      name="signup-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="hr@company.com"
                      value={signUpData.email}
                      onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                      required
                      aria-invalid={authError ? true : undefined}
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <PasswordInput
                      id="signup-password"
                      autoComplete="new-password"
                      value={signUpData.password}
                      onChange={(value) => setSignUpData({ ...signUpData, password: value })}
                      minLength={6}
                      describedBy="signup-password-hint"
                    />
                    <p id="signup-password-hint" className="text-sm text-muted-foreground">
                      At least 6 characters.
                    </p>
                  </div>

                  <Button type="submit" disabled={loading} className="h-10 w-full">
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Creating account…
                      </>
                    ) : (
                      "Create account"
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <p className="mt-4 text-center text-sm text-muted-foreground sm:hidden">
            {isSignIn ? "New here?" : "Already registered?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(isSignIn ? "signup" : "signin")}
              className="rounded font-medium text-primary transition-colors duration-150 hover:text-primary-hover"
            >
              {isSignIn ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
