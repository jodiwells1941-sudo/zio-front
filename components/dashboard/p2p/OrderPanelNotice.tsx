import Link from "next/link";

export default function OrderPanelNotice({ backHref, blocked, hasOrder }: {
  backHref: string;
  blocked: boolean;
  hasOrder: boolean;
}) {
  return (
    <div className="container p2pContainer py-4">
      <p role="status">
        {blocked ? "This order is unavailable in this panel." : hasOrder ? "Loading order…" : "Select an order to view its details."}
      </p>
      {(blocked || !hasOrder) && <Link href={backHref}>Back to orders</Link>}
    </div>
  );
}
