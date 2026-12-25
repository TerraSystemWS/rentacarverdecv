import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, isLocale, negotiateLocale } from "./i18n/config";
import { LOCALE_HEADER, PATH_HEADER, isLocalized, localizePath, splitLocale } from "./i18n/paths";

// Endereços por língua (regras em i18n/paths.ts):
//  /en/cars  → mostra a página /cars em inglês
//  /cars     → português; quem escolheu (ou tem o browser em) EN/FR vai para o seu endereço
//  /en/login → /login (sem versão por língua; a escolha fica no cookie)
export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	const headers = new Headers(request.headers);
	headers.delete(LOCALE_HEADER);
	headers.delete(PATH_HEADER);

	const { locale, path } = splitLocale(pathname);
	const go = (to: string) => {
		const url = request.nextUrl.clone();
		url.pathname = to;
		return NextResponse.redirect(url, 307);
	};

	if (locale && (locale === defaultLocale || !isLocalized(path))) {
		// "//" no caminho nunca pode virar um endereço de fora
		const res = go(path.replace(/^\/+/, "/"));
		res.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 31536000, sameSite: "lax" });
		return res;
	}
	if (!isLocalized(path) || !["GET", "HEAD"].includes(request.method)) {
		return NextResponse.next({ request: { headers } });
	}

	if (!locale) {
		const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
		const wanted = isLocale(cookie) ? cookie : negotiateLocale(request.headers.get("accept-language"));
		if (wanted !== defaultLocale) return go(localizePath(path, wanted));
	}

	headers.set(LOCALE_HEADER, locale ?? defaultLocale);
	headers.set(PATH_HEADER, path);
	if (!locale) return NextResponse.next({ request: { headers } });
	const url = request.nextUrl.clone();
	url.pathname = path;
	return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
	// Fora: ficheiros (com ponto), recursos do Next e o painel
	matcher: ["/((?!_next|_vercel|api/|dashboard|.*\\..*).*)"],
};
