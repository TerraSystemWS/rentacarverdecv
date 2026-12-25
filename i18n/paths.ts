import { defaultLocale, isLocale, type Locale } from "./config";

// Endereços por língua: o PT fica sem prefixo (/cars) e as outras línguas com
// ele (/en/cars, /fr/cars). Só as páginas públicas que o Google deve mostrar;
// login, perfil, pagamento, links de emails e painel têm um só endereço e
// seguem o cookie. Quem trata os prefixos é o proxy.ts.
const LOCALIZED = /^\/(?:$|(?:about|contact|gallery|motoristas|condicoes-gerais|politica-cancelamento|politica-privacidade|eliminar-conta)$|(?:cars|posts)(?:\/[^/]+)?$)/;

/** Páginas fixas com endereço por língua (sitemap). */
export const STATIC_PATHS = ["/", "/cars", "/about", "/contact", "/posts", "/gallery", "/motoristas", "/condicoes-gerais", "/politica-cancelamento", "/politica-privacidade", "/eliminar-conta"];

export const SITE_URL = "https://www.rentacarverde.cv";

// Do proxy.ts para o servidor: língua e caminho sem prefixo.
export const LOCALE_HEADER = "x-rcv-locale";
export const PATH_HEADER = "x-rcv-path";

export const isLocalized = (path: string) => LOCALIZED.test(path);

/** "/en/cars" → { locale: "en", path: "/cars" }; sem prefixo, locale = null. */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
	const [, first, ...rest] = pathname.split("/");
	return isLocale(first) ? { locale: first, path: `/${rest.join("/")}` } : { locale: null, path: pathname };
}

/** Endereço interno na língua pedida; o que não tem versão por língua fica igual. */
export function localizePath(href: string, locale: string): string {
	if (locale === defaultLocale || !isLocale(locale) || !href.startsWith("/") || href.startsWith("//")) return href;
	const [, path, rest] = href.match(/^([^?#]*)([^]*)$/) as RegExpMatchArray;
	if (!isLocalized(path)) return href;
	return `/${locale}${path === "/" ? "" : path}${rest}`;
}

/** canonical + hreflang de uma página pública. */
export function pageAlternates(path: string, locale: string) {
	const url = (l: string) => `${SITE_URL}${localizePath(path, l)}`.replace(/\/$/, "");
	return { canonical: url(locale), languages: { pt: url("pt"), en: url("en"), fr: url("fr"), "x-default": url("pt") } };
}
