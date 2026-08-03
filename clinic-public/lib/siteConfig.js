// Single source of truth for values that get repeated verbatim across pages
// (phone links, SEO tags) so they can be changed here instead of hunting
// through JSX. Both are safe to expose to the browser (NEXT_PUBLIC_*) since
// neither is a secret.

const rawPhone = process.env.NEXT_PUBLIC_CLINIC_PHONE || "+91 44 4000 1234";

export const SITE_NAME = "Opscare";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://opscare.com";

// Human-readable form for display text, e.g. "+91 44 4000 1234".
export const CLINIC_PHONE_DISPLAY = rawPhone;
// Digits-and-plus-only form for tel: links, e.g. "+914440001234".
export const CLINIC_PHONE_TEL = rawPhone.replace(/[^\d+]/g, "");
