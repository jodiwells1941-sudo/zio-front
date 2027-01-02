import React from 'react';
import Image from 'next/image';
import SearchBox from './SearchBox';

export default function SupportIntro({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (v: string) => void;
}) {
  return (
    <div className="support-content">
      <div className="support-copy">
        <h2>Hello, How Can We<br /><em>Help You?</em></h2>
        <p className="support-subtitle">Search for answers, browse topics, or contact our support team.</p>

        <SearchBox value={search} onChange={setSearch} />

        <div className="support-popular-links" aria-label="Popular support searches">
          <span className="support-popular-label"><span aria-hidden="true">🔥</span> Popular:</span>
          {['Account', 'Payment', 'Ticket', 'Winning', 'Investment'].map((item) => (
            <button key={item} type="button" onClick={() => setSearch(item)}>{item}</button>
          ))}
        </div>
      </div>
      <div className="support-hero-art" aria-hidden="true">
        <div className="support-art-glow" />
        <Image src="/images/support-headset-hero.png" alt="" width={1024} height={1024} priority />
      </div>
    </div>
  );
}
