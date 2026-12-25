// Página a que o cliente volta depois de entrar (/login?next=...). Sem isto, o
// link do email "avalie o seu aluguer" (/profile?avaliar=60&estrelas=4) perdia-se
// no login. Só aceita a área de cliente: um "next" de fora nunca serve para
// mandar alguém para outro site.
const ALLOWED = /^\/profile(\?[\w=&]*)?$/;

export function loginUrlFor(pathWithQuery: string): string {
	return ALLOWED.test(pathWithQuery) && pathWithQuery !== "/profile"
		? `/login?next=${encodeURIComponent(pathWithQuery)}`
		: "/login";
}

export function afterLoginPath(fallback: string): string {
	if (typeof window === "undefined") return fallback;
	const next = new URLSearchParams(window.location.search).get("next");
	return next && ALLOWED.test(next) ? next : fallback;
}
