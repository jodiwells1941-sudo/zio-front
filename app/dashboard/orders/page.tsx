'use client';

import AdsTable from '@/components/dashboard/ads/AdsTable';
import P2PTopNav from '@/components/dashboard/p2p/P2PTopNav';

export default function OrderPage() {

  return (
    <div className="p2pPage user-orders-page mt-3">
      <P2PTopNav />
      <div className="container-fluid px-2 py-3">
        {/* Trades Table Section */}
        <div className="trades-section">
          <AdsTable />
        </div>
      </div>
    </div>
  );
}
