import { JsonLd } from "@/components/seo/JsonLd";
import { StudioBookingPageView } from "@/components/studio/StudioBookingPageView";
import { buildStudioBookingJsonLd } from "@/lib/seo";

export default function TarifsPage() {
  return (
    <>
      <JsonLd data={buildStudioBookingJsonLd()} />
      <StudioBookingPageView />
    </>
  );
}
