"use client";

import * as React from "react";
import Link from "next/link";
import { registerAction, type AuthFormState } from "@/lib/auth/actions";
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input } from "@platform/ui";

export function RegisterForm() {
  const [state, action, pending] = React.useActionState<AuthFormState, FormData>(registerAction, {});

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create Customer Account</CardTitle>
        <CardDescription>
          Optional account for tracking orders, saved addresses, exchanges, and warranties in one place.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <Field label="Full name" htmlFor="register-name" required>
            <Input
              id="register-name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              required
            />
          </Field>

          <Field label="Email address" htmlFor="register-email" required>
            <Input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="aarav@example.com"
              required
            />
          </Field>

          <Field
            label="Password"
            htmlFor="register-password"
            hint="At least 8 characters with letters and numbers"
            required
          >
            <Input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
            />
          </Field>

          <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
            Create Account
          </Button>

          <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
            Already registered?{" "}
            <Link href="/login" className="font-medium text-[var(--text-primary)] underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
