"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = mode === "sign-in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name });
      if (result.error) {
        setError(result.error.message ?? "Unable to authenticate. Check your details and try again.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the sign-in service. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const signup = mode === "sign-up";
  return (
    <form className="auth-form" onSubmit={submit}>
      {signup && <label>Your name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required /></label>}
      <label>Email address<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" required /></label>
      <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={8} required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-forest" type="submit" disabled={pending}>{pending ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
      <p className="auth-switch">{signup ? "Already have an account?" : "New to the CMS?"} <Link href={signup ? "/auth/sign-in" : "/auth/sign-up"}>{signup ? "Sign in" : "Create an account"}</Link></p>
    </form>
  );
}