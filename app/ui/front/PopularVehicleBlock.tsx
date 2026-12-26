// PopularVehicleBlock.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import Link from "@/app/ui/front/LocaleLink";
import { useTranslations } from "next-intl";
import { useVehicleTerms } from "@/lib/i18n/useVehicleTerms";
import { useFormatPrice } from "@/lib/i18n/format";
import "swiper/css";
import "swiper/css/navigation";
import { Vehicle } from "@/lib/api/types";
import { Settings2, Fuel } from "lucide-react";
import DiscountRibbon from "./veiculos/DiscountRibbon";
import { VehicleRating } from "./reviews/Stars";
import { authFetch } from "@/app/auth/api";
import { endpoints } from "@/lib/api/endpoints";

import { API_BASE_URL } from "@/lib/api/endpoints";

export default function PopularVehicleBlock({ initial = null }: { initial?: Vehicle[] | null }) {
	const t = useTranslations("popularVehicles");
	const tv = useTranslations("vehicle");
	const term = useVehicleTerms();
	const price = useFormatPrice();
	const [vehicles, setVehicles] = useState<Vehicle[]>(initial ?? []);
	const [loading, setLoading] = useState(initial === null);

	const getImageSrc = (url: string) => {
		if (!url) return "";
		if (url.startsWith('/uploads')) {
			return `${API_BASE_URL}${url}?w=640`;
		}
		return url;
	};

	// Já vem do servidor; só se pede aqui se lá a API não respondeu.
	useEffect(() => {
		if (initial !== null) return;
		const fetchVehicles = async () => {
			try {
				const res = await authFetch(endpoints.vehicles.list(8), { auth: false });
				if (res.ok) {
					const data = await res.json();
					setVehicles(data);
				}
			} catch (error) {
				console.error("Error fetching popular vehicles:", error);
			} finally {
				setLoading(false);
			}
		};
		fetchVehicles();
	}, [initial]);

	return (
		<section className="popular-vehicle-block py-24 bg-green-50">
			<div className="container mx-auto px-4">
				{/* Header */}
				<div className="row tb default-margin-bottom yellow-theme">
					<div className="col-md-9 col-sm-8 block-title-area tb-cell">
						<div className="heading-content style-one border">
							<h3 className="subtitle">{t("subtitle")}</h3>
							<h2 className="title">{t("title")}</h2>
						</div>
					</div>

					<div className="col-md-3 col-sm-4 hidden-xs block-navigation-area tb-cell">
						<div className="pull-right">
							<div className="item-navigation hidden-xs">
								<button className="previous-item bg-white w-10 min-w-[2.5rem] h-10 border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-50 transition mr-2" aria-label={tv("previous")}>
									<i className="fa fa-angle-left"></i>
								</button>
								<button className="next-item bg-white w-10 min-w-[2.5rem] h-10 border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-50 transition" aria-label={tv("next")}>
									<i className="fa fa-angle-right"></i>
								</button>
							</div>

							<div className="view-all-item">
								<Link href="/cars" className="view-all-btn">
									{tv("viewAll")}
								</Link>
							</div>
						</div>
					</div>
				</div>

				{/* Slider */}
				{loading ? (
					<div className="flex justify-center py-20">
						<div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-green-500 border-r-transparent"></div>
					</div>
				) : (
					<Swiper
						modules={[Navigation]}
						navigation={{
							nextEl: ".next-item",
							prevEl: ".previous-item",
						}}
						spaceBetween={24}
						slidesPerView={1}
						breakpoints={{
							640: { slidesPerView: 1 },
							768: { slidesPerView: 2 },
							1024: { slidesPerView: 3 },
							1280: { slidesPerView: 4 },
						}}
					>
						{vehicles.map((vehicle) => (
							<SwiperSlide key={vehicle.id} className="h-auto">
								<div className="vehicle-content bg-green-100 rounded-lg overflow-hidden shadow hover:shadow-lg transition h-full flex flex-col">
									<div className="vehicle-thumbnail relative">
										<DiscountRibbon percent={vehicle.discountPercent} />
										<Link href={`/cars/${vehicle.slug ?? vehicle.id}`}>
											<img
												src={vehicle.images && vehicle.images.length > 0 ? getImageSrc(vehicle.images[0].url) : ""}
												alt={`${vehicle.make} ${vehicle.model}`}
												className="w-full !h-48 !object-cover"
											/>
										</Link>
									</div>
									<div className="vehicle-bottom-content p-4 flex-grow">
										<h3 className="vehicle-title text-xl font-semibold">
											<Link href={`/cars/${vehicle.slug ?? vehicle.id}`}>{vehicle.make} {vehicle.model}</Link>
										</h3>
										<VehicleRating average={vehicle.ratingAverage} count={vehicle.ratingCount} className="mt-1" />
										<div className="vehicle-meta flex flex-col items-center gap-2 mt-3">
											<div className="flex items-center gap-4 text-gray-500 text-xs font-bold uppercase tracking-wider">
												<div className="flex items-center gap-1.5">
													<Settings2 className="w-3.5 h-3.5 text-green-600" />
													<span>{term(vehicle.gearbox) || tv("notAvailable")}</span>
												</div>
												<div className="flex items-center gap-1.5">
													<Fuel className="w-3.5 h-3.5 text-green-600" />
													<span>{term(vehicle.fuelType) || tv("notAvailable")}</span>
												</div>
											</div>
											<div className="mt-1">
												<span className="font-black text-green-600 text-lg">
													{price(vehicle.pricePerDay)}
												</span>
												<span className="text-gray-400 text-[10px] uppercase font-bold ml-1">{tv("perDay")}</span>
											</div>
										</div>
									</div>
								</div>
							</SwiperSlide>
						))}
					</Swiper>
				)}

				{/* Mobile "View all" */}
				<div className="block mt-6 md:hidden text-center">
					<Link
						href="/cars"
						className="view-all-btn inline-block"
					>
						{tv("viewAll")}
					</Link>
				</div>
			</div>
		</section>
	);
}
