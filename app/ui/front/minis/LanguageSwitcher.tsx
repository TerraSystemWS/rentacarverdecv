"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { LOCALE_COOKIE, locales, localeNames, type Locale } from "@/i18n/config";
import { localizePath, splitLocale } from "@/i18n/paths";

// Seletor PT / EN / FR no topo do site. Guarda a escolha num cookie (1 ano) e
// abre o endereço da mesma página nessa língua. Carrega a página de novo: os
// textos vêm do layout, que o Next não volta a pedir numa navegação normal.
export default function LanguageSwitcher() {
	const current = useLocale();
	const [busy, setBusy] = useState(false);

	function choose(locale: Locale) {
		if (locale === current) return;
		setBusy(true);
		document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
		const { pathname, search } = window.location;
		const target = localizePath(splitLocale(pathname).path + search, locale);
		if (target === pathname + search) window.location.reload();
		else window.location.assign(target);
	}

	return (
		<div className="lang-switcher" role="group" aria-label="Idioma / Language / Langue" aria-busy={busy}>
			{locales.map((l) => (
				<button
					key={l}
					type="button"
					lang={l}
					title={localeNames[l]}
					aria-pressed={l === current}
					className={l === current ? "is-active" : undefined}
					onClick={() => choose(l)}
				>
					{l.toUpperCase()}
				</button>
			))}
		</div>
	);
}
