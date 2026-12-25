"use client";

import { errorMessage } from "@/lib/utils/errors";
import React, { useRef, useState } from "react";
import { useAuth } from "../../auth/AuthContext";
import { useRouter } from "next/navigation";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

export default function DashboardLoginPage() {
	const router = useRouter();
	const { login, isLoading, isAuthenticated, user } = useAuth();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [turnstileToken, setTurnstileToken] = useState<string>("");
	const turnstileRef = useRef<TurnstileInstance>(null);

	const roles: string[] =
		user?.roles ??
		user?.authorities?.map((a) => a.authority) ??
		[];

	const isAdmin =
		roles.includes("ROLE_ADMIN") || roles.includes("ADMIN");

	// ✅ Se já estiver logado: admin → dashboard, não-admin → front
	React.useEffect(() => {
		if (isLoading || !isAuthenticated) return;
		router.replace(isAdmin ? "/dashboard" : "/");
	}, [isLoading, isAuthenticated, isAdmin, router]);

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		if (!turnstileToken) {
			setError("Por favor, resolva o desafio de segurança (Captcha).");
			return;
		}

		setSubmitting(true);

		try {
			await login(email, password, turnstileToken);
			// ✅ não redireciona aqui — o layout decide
		} catch (e) {
			setError(errorMessage(e) || "Falha no login");
			// Token do Turnstile é de uso único — sem isto, uma tentativa
			// falhada obrigava a recarregar a página para tentar de novo.
			turnstileRef.current?.reset();
			setTurnstileToken("");
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 sm:p-10">
			<div className="w-full max-w-[480px] animate-in fade-in slide-in-from-bottom-10 duration-1000">
				<div className="mb-12 text-center">
					<div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-zinc-900 dark:bg-primary text-white mb-6 shadow-xl">
						<span className="text-2xl font-black">V</span>
					</div>
					<h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 mb-2">
						Acesso Admin
					</h1>
					<p className="text-xs font-bold text-zinc-400 uppercase tracking-[0.2em]">
						Rent a Car Verde • Portal de Gestão
					</p>
				</div>

				<div className="card-solid p-10 shadow-sm border border-zinc-200 dark:border-zinc-800 relative overflow-hidden">
					<div className="absolute top-0 left-0 w-full h-1 bg-primary"></div>

					<form onSubmit={onSubmit} className="space-y-6 relative z-10">
						<div className="space-y-2">
							<label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-0.5">
								Email
							</label>
							<input
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								autoComplete="email"
								placeholder="admin@rentacarverde.cv"
								className="w-full h-12 px-4 rounded-md bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium text-zinc-900 dark:text-zinc-100 text-sm"
							/>
						</div>

						<div className="space-y-2">
							<label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-0.5">
								Palavra-passe
							</label>
							<input
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								type="password"
								autoComplete="current-password"
								placeholder="••••••••"
								className="w-full h-12 px-4 rounded-md bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium text-zinc-900 dark:text-zinc-100 text-sm"
							/>
						</div>

						{error && (
							<div className="p-4 rounded-md bg-destructive/5 border border-destructive/20 text-destructive text-[11px] font-bold animate-in fade-in duration-300">
								{error}
							</div>
						)}

						<div className="flex justify-center">
							<Turnstile
								ref={turnstileRef}
								siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
								onSuccess={(token) => setTurnstileToken(token)}
								options={{ theme: "auto" }}
							/>
						</div>

						<button
							type="submit"
							disabled={submitting || isLoading}
							className="btn-primary w-full h-12 text-xs tracking-widest shadow-sm rounded-md"
						>
							{submitting || isLoading ? (
								<div className="flex items-center gap-2">
									<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
									<span>Entrando...</span>
								</div>
							) : (
								"Entrar no Sistema"
							)}
						</button>
					</form>
				</div>

				<p className="mt-10 text-center text-sm font-black text-zinc-400 uppercase tracking-widest leading-loose">
					&copy; {new Date().getFullYear()} Rent a Car Verde.<br />
					Sistema de Gestão de Frota Premium.
				</p>
			</div>
		</div>
	);
}
