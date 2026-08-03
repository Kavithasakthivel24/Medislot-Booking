import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Was a full "quick booking" form + doctor stock photo duplicating the real
// booking flow at /booking — replaced with a simple CTA banner pointing
// there instead, since that page already handles picking a doctor and slot.
export default function QuickAppointmentForm() {
  return (
    <section className="section container">
      <div className="cta-banner">
        <div className="cta-banner-copy">
          <h2>Ready to see a doctor?</h2>
          <p>
            Pick a department, choose a doctor, and grab a slot — takes about a
            minute.
          </p>
        </div>
        <Link href="/booking" className="btn btn-primary">
          Book a visit <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
