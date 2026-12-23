"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { inquiryInputSchema } from "@/lib/validation/content";
import type { z } from "zod";

type InquiryValues = z.infer<typeof inquiryInputSchema>;

export function InquiryForm() {
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<InquiryValues>({ resolver: zodResolver(inquiryInputSchema) });

  async function submit(values: InquiryValues) {
    setFormError("");
    const response = await fetch("/api/inquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
    if (!response.ok) {
      setFormError(response.status === 429 ? "Please wait a moment before trying again." : "We could not send your message. Please try again.");
      return;
    }
    setSubmitted(true);
  }

  if (submitted) return <p className="form-success" role="status">Thank you. Your message is with us.</p>;
  return <form className="inquiry-form" onSubmit={handleSubmit(submit)} noValidate>
    <label>Name<input {...register("name")} autoComplete="name" />{errors.name && <span>{errors.name.message}</span>}</label>
    <label>Email<input {...register("email")} type="email" autoComplete="email" />{errors.email && <span>{errors.email.message}</span>}</label>
    <label>I am interested in<select {...register("interest")} defaultValue=""><option value="">Choose one</option><option>School garden</option><option>Workshop or visit</option><option>Community gardening</option><option>Venue rental</option><option>Other</option></select></label>
    <label>Message<textarea {...register("message")} rows={5} />{errors.message && <span>{errors.message.message}</span>}</label>
    <label className="honeypot" aria-hidden="true">Website<input {...register("website")} tabIndex={-1} autoComplete="off" /></label>
    {formError && <p className="form-error" role="alert">{formError}</p>}
    <button className="button button-forest" type="submit" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send message"}</button>
  </form>;
}