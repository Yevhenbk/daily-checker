import { redirect } from "next/navigation";
import { LanguagePicker } from "@/components/locale";
import { LoginForm } from "@/components/login-form";
import { isLoggedIn } from "@/lib/auth";

export default async function LoginPage() {
  if (await isLoggedIn()) redirect("/");
  return (
    <main className="login">
      <header className="login-head">
        <h1>Daily Checker</h1>
        <LanguagePicker />
      </header>
      <LoginForm />
    </main>
  );
}
