"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      router.push("/admin");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef1ec] px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-[1.5rem] border border-emerald-950/10 bg-white p-8 shadow-xl">
        <h1 className="text-3xl font-bold">Acesso administrativo</h1>
        <p className="mt-2 text-sm text-[#60716b]">Entre com uma conta marcada como administradora.</p>
        <label className="mt-7 block text-sm font-bold" htmlFor="email">E-mail</label>
        <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-emerald-950/15 px-4" />
        <label className="mt-5 block text-sm font-bold" htmlFor="password">Senha</label>
        <input id="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-emerald-950/15 px-4" />
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button disabled={loading} type="submit" className="mt-6 h-12 w-full rounded-full bg-[#18332c] font-bold text-white disabled:opacity-60">
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
