import { CityPhotoBoothPage, cityMetadata } from "@/components/sections/eventaj/redesign/city-photo-booth-page";
import { celje } from "@/content/eventaj/photo-booth-cities";

export const metadata = cityMetadata(celje);

export default function Page() {
  return <CityPhotoBoothPage city={celje} />;
}
