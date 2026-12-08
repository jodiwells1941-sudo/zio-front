'use client';

import MerchantOrderTable from "./MerchantOrderTable";



export default function OrderPage() {

  return (
    <div className="p2pPage merchant-orders-page">
      <div className="container-fluid merchant-orders-container">
        <div className="merchant-orders-heading mt-3"><span className="merchant-orders-heading-icon"><i className="fa-solid fa-receipt" aria-hidden="true" /></span><div><h1>Merchant Orders</h1><p>Track orders placed on your merchant ads and open any trade to manage it.</p></div></div>
        <div className="trades-section">
          <MerchantOrderTable />
        </div>
      </div>
    </div>
  );
}
