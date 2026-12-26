import { Vehicle } from "@/lib/api/types";
import { Settings2, Fuel } from "lucide-react";
import DiscountRibbon from "./DiscountRibbon";

import { API_BASE_URL } from "@/lib/api/endpoints";
import { useLocale, useTranslations } from "next-intl";
import { localizePath } from "@/i18n/paths";
import { useVehicleTerms } from "@/lib/i18n/useVehicleTerms";
import { useFormatPrice } from "@/lib/i18n/format";
import { VehicleRating } from "../reviews/Stars";

type CarroProps = {
	car: Vehicle;
};

const Carro: React.FC<CarroProps> = ({ car }) => {
	const tv = useTranslations("vehicle");
	const term = useVehicleTerms();
	const price = useFormatPrice();
	const href = localizePath(`/cars/${car.slug ?? car.id}`, useLocale());
	const getImageSrc = (url: string) => {
		if (!url) return "";
		if (url.startsWith('/uploads')) {
			return `${API_BASE_URL}${url}?w=640`;
		}
		return url;
	};

	const firstImage = car.images && car.images.length > 0 ? getImageSrc(car.images[0].url) : "";

	return (
		<div className="vehicle-content theme-yellow vehicle-card-light h-full flex flex-col">
			<div className="vehicle-thumbnail relative">
				<DiscountRibbon percent={car.discountPercent} />
				<a href={href}>
					<img loading="lazy" src={firstImage} alt={`${car.make} ${car.model}`} className="w-full !h-48 !object-cover" />
				</a>
			</div>
			<div className="vehicle-bottom-content p-4 flex-grow flex flex-col">
				<h2 className="vehicle-title text-xl font-semibold mb-2">
					<a href={href}>{car.make} {car.model}</a>
				</h2>
				<VehicleRating average={car.ratingAverage} count={car.ratingCount} className="mb-2" />
				<div className="vehicle-meta mt-auto flex flex-col gap-3">
					<div className="flex items-center gap-4 text-gray-600 text-[11px] font-bold uppercase tracking-wider">
						<div className="flex items-center gap-1.5">
							<Settings2 className="w-3.5 h-3.5 text-green-600" />
							<span>{term(car.gearbox) || tv("notAvailable")}</span>
						</div>
						<div className="flex items-center gap-1.5">
							<Fuel className="w-3.5 h-3.5 text-green-600" />
							<span>{term(car.fuelType) || tv("notAvailable")}</span>
						</div>
					</div>
					<div className="meta-item pt-2 border-t border-gray-200 italic">
						<span className="font-black text-green-700 text-lg">
							{price(car.pricePerDay)}
						</span>
						<span className="text-gray-500 text-[10px] uppercase font-bold ml-1">{tv("perDay")}</span>
					</div>
				</div>
			</div>
		</div>
	);
};

export default Carro;
