import HomeContent from "../components/HomeContent";
import { SITE_NAME, SITE_URL, CLINIC_PHONE_TEL } from "../lib/siteConfig";

const title = "Opscare — Book a Doctor Appointment Online";
const description =
  "See real-time doctor availability at Opscare clinic, pick a slot that works, and walk in knowing exactly when you'll be seen. No phone tag, no front-desk queue.";
const bannerImage =
  "https://images.unsplash.com/photo-1758691461957-474a7686e388?auto=format&fit=crop&w=1200&h=900&q=80";

export const metadata = {
  title,
  description,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title,
    description,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: bannerImage,
        width: 1200,
        height: 900,
        alt: "Doctor and patient in consultation at Opscare clinic",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [bannerImage],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "MedicalClinic",
  name: SITE_NAME,
  url: SITE_URL,
  telephone: CLINIC_PHONE_TEL,
  image: bannerImage,
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeContent />
    </>
  );
}
