import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_HEADER } from "./paths";
import { LOCALE_COOKIE, isLocale, negotiateLocale } from "./config";

export default getRequestConfig(async () => {
	// Endereço com língua (proxy.ts) > escolha guardada > língua do browser
	const fromPath = (await headers()).get(LOCALE_HEADER);
	const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
	const locale = isLocale(fromPath)
		? fromPath
		: isLocale(fromCookie)
		? fromCookie
		: negotiateLocale((await headers()).get("accept-language"));

	return {
		locale,
		messages: (await import(`../messages/${locale}.json`)).default,
		timeZone: "Atlantic/Cape_Verde",
	};
});
