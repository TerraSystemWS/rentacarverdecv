"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import type { CompanyProfile, Vehicle } from "@/lib/api/types";
import { socialUrl } from "@/lib/utils/socialLinks";

const ptDate = (d: string) => d.split("-").reverse().join("/");

/**
 * Abre o WhatsApp da empresa com a mensagem já escrita (carro e datas). O
 * número vem de Definições → Redes Sociais; sem ele, o botão não aparece.
 */
export default function WhatsAppAsk({ vehicle, startDate, startTime, endDate, endTime }: {
	vehicle: Vehicle;
	startDate: string;
	startTime: string;
	endDate: string;
	endTime: string;
}) {
	const t = useTranslations("carDetail.whatsapp");
	const [base, setBase] = useState("");

	useEffect(() => {
		fetch(`${API_BASE_URL}${endpoints.companyProfile.public}`)
			.then((res) => (res.ok ? res.json() : null))
			.then((c: CompanyProfile | null) => setBase(socialUrl("whatsappUrl", c?.whatsappUrl)))
			.catch(() => { /* sem número não há botão */ });
	}, []);

	if (!base) return null;

	const car = `${vehicle.make} ${vehicle.model}`;
	const question = startDate && endDate && endDate >= startDate
		? t("withDates", { car, start: ptDate(startDate), startTime, end: ptDate(endDate), endTime })
		: t("noDates", { car });
	const text = `${question}\n${window.location.origin}/cars/${vehicle.slug ?? vehicle.id}`;

	return (
		<a
			href={`${base}${base.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`}
			target="_blank"
			rel="noopener noreferrer"
			className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-bold no-underline"
			// Inline: o CSS do modelo muda a cor dos links deste formulário.
			style={{ backgroundColor: "#0b7a5e", color: "#fff" }}
		>
			<i className="fa fa-whatsapp" aria-hidden="true" style={{ position: "static", color: "#fff", fontSize: 20 }}></i>
			{t("button")}
		</a>
	);
}
