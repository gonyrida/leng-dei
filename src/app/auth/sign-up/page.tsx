import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata = { title: "Create an account · Leng Dei" };

export default function SignUpPage() {
  return <main className="auth-screen"><Link className="auth-brand" href="/">Leng Dei <span>លេងដី</span></Link><section className="auth-panel"><p className="eyebrow">LENG DEI · CONTENT STUDIO</p><h1>Create an account.</h1><p>Access is granted separately by a Leng Dei administrator.</p><AuthForm mode="sign-up" /></section></main>;
}