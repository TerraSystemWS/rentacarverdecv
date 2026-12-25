"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "next-intl";
import { localizePath } from "@/i18n/paths";

/** Link do site público: mantém a língua no endereço (/cars → /en/cars). */
export default function LocaleLink({ href, ...props }: ComponentProps<typeof NextLink>) {
	const locale = useLocale();
	return <NextLink href={typeof href === "string" ? localizePath(href, locale) : href} {...props} />;
}
