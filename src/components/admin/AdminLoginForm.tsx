"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { loginAdminAction } from "@/app/admin/actions";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from "@/components/ui";

export function AdminLoginForm() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});

    try {
      const result = await loginAdminAction({ email, password });
      if (!result.ok) {
        setErrorMsg(result.error.message);
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        return;
      }

      pushToast({
        tone: "success",
        title: `Welcome back, ${result.data.name}`,
        description: `Signed in with ${result.data.role} access.`,
      });
      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Unable to complete sign-in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card tone="warm" className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-2 border-b border-[#4A3728]/10 pb-5">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#4A3728] text-[#F5EFE6]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold tracking-[0.18em] text-[#A44A3F] uppercase">
          Relax • Tehatta
        </p>
        <CardTitle className="text-3xl text-[#4A3728]">Staff &amp; Admin Portal</CardTitle>
        <CardDescription>
          Sign in with your assigned hospitality account to manage menus, dining
          spaces, rooms, enquiries, and website content.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4 pt-5">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-lg border border-[#A44A3F]/45 bg-[#A44A3F]/10 px-3.5 py-2.5 text-sm text-[#4A3728]"
            >
              {errorMsg}
            </div>
          ) : null}

          <Input
            label="Work Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="staff@relaxtehatta.local"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            disabled={submitting}
          />

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            disabled={submitting}
          />
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 pt-4">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            leftIcon={<LockKeyhole className="h-4 w-4" aria-hidden="true" />}
          >
            {submitting ? "Signing in..." : "Sign In to Dashboard"}
          </Button>

          <div className="flex items-center justify-between pt-1 text-xs text-[#2A2A2A]/75">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-medium text-[#4A3728] hover:text-[#A44A3F] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Relax Website</span>
            </Link>
            <span>Role-protected session</span>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
