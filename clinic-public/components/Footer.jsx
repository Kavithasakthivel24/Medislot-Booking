export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>Opscare</h4>
            <p>Neighbourhood primary and specialist care, booked in under two minutes.</p>
          </div>
          <div>
            <h4>Clinic</h4>
            <a href="/doctors">Find a doctor</a>
            <a href="/services">Our services</a>
            <a href="/about">About us</a>
            <a href="/contact">Contact</a>
          </div>
          <div>
            <h4>Patients</h4>
            <a href="/booking">Book a visit</a>
            <a href="/symptom-checker">Symptom checker</a>
            <a href="/emergency">Emergency</a>
            <a href="/dashboard">My appointments</a>
            <a href="/login">Sign in</a>
          </div>
          <div>
            <h4>Reach us</h4>
            <p>18 Elm Grove Road, Chennai</p>
            <p>Mon – Sat, 8am – 8pm</p>
            <p>hello@meridianclinic.example</p>
          </div>
        </div>
        <div className="footer-bottom">
          
        </div>
      </div>
    </footer>
  );
}
