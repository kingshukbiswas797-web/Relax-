"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";
import { AdminApiError, adminFetch } from "./adminApi";
import type { AdminProfile } from "./AdminTypes";

export function AdminLoginForm() {
  const router = useRouter();
  const errorBannerRef = React.useRef<HTMLDivElement>(null);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | undefined>();
  const [passwordError, setPasswordError] = React.useState<string | undefined>();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError(undefined);
    setPasswordError(undefined);
    setFormError(null);

    const trimmedEmail = email.trim().toLowerCase();
    let hasClientError = false;

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Please enter a valid staff or administrator email address.");
      hasClientError = true;
    }

    if (!password) {
      setPasswordError("Please enter your password.");
      hasClientError = true;
    }

    if (hasClientError) {
      return;
    }

    setIsSubmitting(true);
    try {
      await adminFetch<AdminProfile>("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      if (err instanceof AdminApiError) {
        if (err.status === 429) {
          setFormError(
            "Too many sign-in attempts from this address. Please wait a few minutes before trying again."
          );
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Unable to reach the server. Please check your connection and retry.");
      }

      window.setTimeout(() => {
        errorBannerRef.current?.focus();
      }, 10);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5EFE6] px-4 py-10 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#4A3728]">
            Relax Staff &amp; Admin Portal
          </h1>
          <p className="text-sm text-[#5C534B]">
            Tehatta, Nadia, West Bengal — Manage menu, rooms, dining enquiries, and site media.
          </p>
        </div>

        <Card elevated>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Lock className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
              Sign in to CMS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {formError && (
                <div
                  ref={errorBannerRef}
                  tabIndex={-1}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3.5 text-sm text-[#8B3D33] focus:outline-none"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <Input
                type="email"
                name="email"
                autoComplete="email"
                label="Staff or Admin Email"
                placeholder="name@relaxtehatta.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
                required
              />

              <Input
                type="password"
                name="password"
                autoComplete="current-password"
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={passwordError}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                loadingText="Signing in..."
                className="w-full"
              >
                Sign In
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#E6DDD0]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
