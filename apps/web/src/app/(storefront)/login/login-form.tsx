"use client";

import * as React from "react";
import Link from "next/link";
import { loginAction, type AuthFormState } from "@/lib/auth/actions";
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input } from "@platform/ui";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(loginAction, {});

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign In</CardTitle>
        <CardDescription>
          Access your customer account, branch staff portal, technician bench, or executive dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}

          <Field label="Email address" htmlFor="login-email" required>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              required
            />
          </Field>

          <Field label="Password" htmlFor="login-password" required>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Minimum 8 characters"
              required
            />
          </Field>

          <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
            Sign In
          </Button>

          <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
            New customer?{" "}
            <Link href="/register" className="font-medium text-[var(--text-primary)] underline underline-offset-4">
              Create an account
            </Link>{" "}
            (not required to browse or track repairs)
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
