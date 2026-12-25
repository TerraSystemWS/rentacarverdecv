"use client";

import { errorMessage } from "@/lib/utils/errors";
import { isValidElement, useEffect, useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

// Documentação interna. Os textos vêm da API (só para quem entra no painel);
// nunca os importar aqui, porque o código do site é público.

type Chapter = { slug: string; title: string; markdown: string };

const slugify = (s: string) =>
	s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function textOf(node: ReactNode): string {
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(textOf).join("");
	return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

const chapterFromUrl = () => new URLSearchParams(window.location.search).get("c");

export default function DocsPage() {
	const [chapters, setChapters] = useState<Chapter[] | null>(null);
	const [err, setErr] = useState<string | null>(null);
	const [slug, setSlug] = useState<string | null>(null);

	useEffect(() => {
		let ignore = false;
		apiFetch<Chapter[]>(endpoints.docs)
			.then((list) => {
				if (ignore) return;
				setSlug(chapterFromUrl());
				setChapters(list);
			})
			.catch((e: unknown) => !ignore && setErr(errorMessage(e) || "Não foi possível carregar a documentação."));
		const onBack = () => setSlug(chapterFromUrl());
		window.addEventListener("popstate", onBack);
		return () => {
			ignore = true;
			window.removeEventListener("popstate", onBack);
		};
	}, []);

	const index = Math.max(0, chapters?.findIndex((c) => c.slug === slug) ?? 0);
	const current = chapters?.[index];
	const sections = useMemo(
		() => (current?.markdown.match(/^## .+$/gm) ?? []).map((l) => l.slice(3).trim()),
		[current],
	);

	function open(c: Chapter) {
		setSlug(c.slug);
		window.history.pushState(null, "", `?c=${c.slug}`);
		window.scrollTo({ top: 0 });
	}

	const step = (c: Chapter | undefined, next: boolean) =>
		c ? (
			<button onClick={() => open(c)} className="flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-200">
				{!next && <ChevronLeft size={16} />}
				{c.title}
				{next && <ChevronRight size={16} />}
			</button>
		) : (
			<span />
		);

	return (
		<div>
			<TopNav title="Documentação" subtitle="Só para a equipa" />
			<PageShell>
				{err ? (
					<div className="mx-auto max-w-xl rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
						<p className="text-sm font-semibold text-destructive">{err}</p>
						<button onClick={() => window.location.reload()} className="btn-outline mt-4">Tentar novamente</button>
					</div>
				) : !chapters || !current ? (
					<div className="flex h-[50vh] items-center justify-center">
						<Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="A carregar" />
					</div>
				) : (
					<div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
						<article className="order-2 min-w-0 rounded-2xl border border-zinc-200 bg-white p-6 md:p-10 lg:order-1">
							<h2 style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.2, margin: "0 0 20px" }} className="text-zinc-900">{current.title}</h2>
							<ReactMarkdown
								remarkPlugins={[remarkGfm]}
								components={{
									h2: ({ children }) => (
										<h3 id={slugify(textOf(children))} style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.3, margin: "36px 0 12px", scrollMarginTop: 120 }} className="text-zinc-900">{children}</h3>
									),
									p: ({ children }) => <p style={{ margin: "0 0 14px", lineHeight: 1.7 }} className="max-w-[75ch] text-[15px] text-zinc-700">{children}</p>,
									ul: ({ children }) => <ul style={{ margin: "0 0 14px", paddingLeft: 22, listStyle: "disc" }} className="max-w-[75ch] space-y-1.5 text-[15px] text-zinc-700">{children}</ul>,
									ol: ({ children }) => <ol style={{ margin: "0 0 14px", paddingLeft: 22, listStyle: "decimal" }} className="max-w-[75ch] space-y-1.5 text-[15px] text-zinc-700">{children}</ol>,
									li: ({ children }) => <li style={{ lineHeight: 1.65, listStyle: "inherit" }}>{children}</li>,
									strong: ({ children }) => <strong className="font-bold text-zinc-900">{children}</strong>,
									code: ({ children }) => <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-[13px] text-zinc-800">{children}</code>,
									table: ({ children }) => (
										<div className="mb-5 overflow-x-auto rounded-xl border border-zinc-200">
											<table style={{ margin: 0 }} className="w-full text-left text-sm text-zinc-700">{children}</table>
										</div>
									),
									th: ({ children }) => <th style={{ padding: "10px 14px" }} className="bg-zinc-50 font-bold text-zinc-900">{children}</th>,
									td: ({ children }) => <td style={{ padding: "10px 14px" }} className="border-t border-zinc-200 align-top">{children}</td>,
								}}
							>
								{current.markdown}
							</ReactMarkdown>
							<div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-zinc-200 pt-6">
								{step(chapters[index - 1], false)}
								{step(chapters[index + 1], true)}
							</div>
						</article>

						{/* Mini menu dos capítulos: à direita; em ecrãs pequenos é uma caixa de escolha por cima do texto. */}
						<nav aria-label="Capítulos" className="order-1 rounded-2xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-28 lg:order-2 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
							<div className="px-3 pb-2 text-xs font-bold text-zinc-500">Capítulos</div>
							<select
								aria-label="Escolher capítulo"
								value={current.slug}
								onChange={(e) => open(chapters.find((c) => c.slug === e.target.value) ?? current)}
								className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 lg:hidden"
							>
								{chapters.map((c) => (
									<option key={c.slug} value={c.slug}>{c.title}</option>
								))}
							</select>
							{chapters.map((c, i) => (
								<div key={c.slug} className="hidden lg:block">
									<button
										onClick={() => open(c)}
										aria-current={i === index ? "page" : undefined}
										className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${i === index ? "bg-primary/10 font-bold text-green-800" : "font-medium text-zinc-600 hover:bg-zinc-100"}`}
									>
										{c.title}
									</button>
									{i === index && sections.length > 0 && (
										<div className="my-1 ml-3 hidden border-l border-zinc-200 pl-2 lg:block">
											{sections.map((s) => (
												<button
													key={s}
													onClick={() => document.getElementById(slugify(s))?.scrollIntoView({ behavior: "smooth" })}
													className="block w-full rounded px-2 py-1 text-left text-[13px] text-zinc-500 hover:text-zinc-900"
												>
													{s}
												</button>
											))}
										</div>
									)}
								</div>
							))}
						</nav>
					</div>
				)}
			</PageShell>
		</div>
	);
}
