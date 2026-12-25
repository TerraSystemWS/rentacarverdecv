"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { LOCALE_COOKIE } from "@/i18n/config";

/** Guarda a língua do endereço, para o login e o pagamento virem na mesma. */
export default function LocaleCookie() {
	const locale = useLocale();
	useEffect(() => {
		document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
	}, [locale]);
	return null;
}
