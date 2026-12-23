import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata = { title: "Admin sign in · Leng Dei" };

export default function SignInPage() {
  return <main className="auth-screen"><Link className="auth-brand" href="/">Leng Dei <span>លេងដី</span></Link><section className="auth-panel"><p className="eyebrow">LENG DEI · CONTENT STUDIO</p><h1>Welcome back.</h1><p>Sign in to manage the Leng Dei website.</p><AuthForm mode="sign-in" /></section></main>;
}