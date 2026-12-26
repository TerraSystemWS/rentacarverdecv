import { fetchVehicles } from "@/lib/seo/vehicles";
import { staticPageMetadata } from "@/lib/seo/metadata";
import CarsList from "./CarsList";

export const generateMetadata = () => staticPageMetadata("cars");

export default async function CarsPage() {
	return <CarsList initial={await fetchVehicles()} />;
}
