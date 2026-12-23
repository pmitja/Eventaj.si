import { CityPhotoBoothPage, cityMetadata } from "@/components/sections/eventaj/redesign/city-photo-booth-page";
import { maribor } from "@/content/eventaj/photo-booth-cities";

export const metadata = cityMetadata(maribor);

export default function Page() {
  return <CityPhotoBoothPage city={maribor} />;
}
