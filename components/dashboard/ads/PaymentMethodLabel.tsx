import type { P2pAdsData } from '@/app/api/p2padsapi';
import styles from './PaymentMethodLabel.module.css';

type PaymentMethod = {
  method_name?: string | null;
  icon_url?: string | null;
  icon_image?: string | null;
  sell_method?: { name?: string | null; icon_url?: string | null } | null;
};

export function paymentMethodMatches(method: PaymentMethod, selectedName?: string): boolean {
  if (!selectedName) return true;
  return (method.method_name || method.sell_method?.name || '').trim().toLowerCase() === selectedName.trim().toLowerCase();
}

export function getAdPaymentMethods(ad: P2pAdsData) {
  if (ad.payment_methods?.length) return ad.payment_methods.filter(method => method.is_active !== false);
  return ad.payment_method ? [ad.payment_method] : [];
}

export default function PaymentMethodLabel({ method, iconOnly = false }: { method: PaymentMethod; iconOnly?: boolean }) {
  const icon = method.icon_url || method.sell_method?.icon_url || method.icon_image;
  const name = method.method_name || method.sell_method?.name || 'Payment method';

  return (
    <span className={styles.label} title={iconOnly ? name : undefined}>
      {icon ? <img src={icon} alt="" width={20} height={20} /> : (
        <span className={styles.initial} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
      )}
      <span className={iconOnly ? 'visually-hidden' : undefined}>{name}</span>
    </span>
  );
}
