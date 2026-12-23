"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BootstrapAdmin() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function bootstrap() {
    setPending(true);
    const response = await fetch("/api/admin/bootstrap", { method: "POST" });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setMessage(result.error ?? "Account setup failed.");
    else router.refresh();
    setPending(false);
  }
  return <div className="bootstrap-box"><button className="button button-forest" type="button" onClick={bootstrap} disabled={pending}>{pending ? "Setting up…" : "Set up first administrator"}</button>{message && <p role="alert">{message}</p>}<small>This only works for the email configured as CMS_BOOTSTRAP_EMAIL, and only before a Super Admin exists.</small></div>;
}