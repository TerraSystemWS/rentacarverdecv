"use client";

import { useTranslations } from "next-intl";
import { vehicleTermMessage } from "./vehicleTerms";

export { sameVehicleTerm, vehicleTermKey } from "./vehicleTerms";

export function useVehicleTerms() {
	const t = useTranslations("vehicleTerms");
	return (value: string | null | undefined): string => {
		if (!value) return "";
		const key = vehicleTermMessage(value);
		return key && t.has(key) ? t(key) : value;
	};
}
