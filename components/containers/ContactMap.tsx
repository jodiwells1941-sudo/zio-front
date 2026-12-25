import Link from "next/link";

const ContactMap = () => (
  <section className="contact-map" aria-label="Location map">
    <div className="container-fluid">
      <div className="map-inner">
        <div className="contact-map-location">
          <span className="contact-map-location-icon"><i className="ti ti-map-pin" aria-hidden="true" /></span>
          <div className="contact-map-location-body">
            <span className="contact-map-location-label">FIND US</span>
            <strong>Our Location</strong>
            <span>New York, NY, USA</span>
            <Link href="https://maps.google.com/?q=New+York,+NY,+USA" target="_blank" rel="noopener noreferrer">Open in Maps <i className="ti ti-arrow-up-right" aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="contact-map-art">
          <iframe
            title="Map of New York, NY"
            src="https://www.google.com/maps?q=New+York,+NY,+USA&z=13&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  </section>
);

export default ContactMap;
