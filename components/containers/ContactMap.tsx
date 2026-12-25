import Image from "next/image";
import Link from "next/link";

const ContactMap = () => (
  <section className="contact-map" aria-label="Location map">
    <div className="container-fluid">
      <div className="map-inner">
        <Image src="/images/contact-map-art.png" width={2048} height={768} alt="Illustrated map of New York City and the Williamsburg Bridge" sizes="(max-width: 767px) 95vw, 90vw" />
        <div className="contact-map-location">
          <i className="ti ti-map-pin" aria-hidden="true" />
          <div><strong>Our Location</strong><span>New York, NY, USA</span><Link href="https://maps.google.com/?q=New+York,+NY,+USA" target="_blank" rel="noopener noreferrer">Open in Maps ↗</Link></div>
        </div>
      </div>
    </div>
  </section>
);

export default ContactMap;
