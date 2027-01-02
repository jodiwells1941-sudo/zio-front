import React from 'react';

export default function SupportHeader() {
  return (
    <div className="support-header">
      <h1>
        <span className="support-heading-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none"><path d="M6 17v-3a10 10 0 0 1 20 0v3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><rect x="4" y="15" width="5" height="9" rx="2.5" fill="currentColor"/><rect x="23" y="15" width="5" height="9" rx="2.5" fill="currentColor"/><path d="M24 24c-1 3-4 4-8 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
        </span>
        Support
      </h1>
      <div className="support-breadcrumb" aria-label="Breadcrumb"><span aria-hidden="true">⌂</span><i>/</i> Support</div>
    </div>
  );
}
