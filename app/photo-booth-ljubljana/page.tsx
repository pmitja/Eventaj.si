import { CityPhotoBoothPage, cityMetadata } from "@/components/sections/eventaj/redesign/city-photo-booth-page";
import { ljubljana } from "@/content/eventaj/photo-booth-cities";

export const metadata = cityMetadata(ljubljana);

export default function Page() {
  return <CityPhotoBoothPage city={ljubljana} />;
}
