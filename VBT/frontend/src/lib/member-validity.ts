export type ValidityKind = 'LIFETIME' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED' | 'UNPAID';

export interface MemberValiditySummary {
  kind: ValidityKind;
  labelEn: string;
  labelBn: string;
  badgeCls: string;
  needsPayment: boolean;
  canRenew: boolean;
}

export function getMemberValidity(opts: {
  billingCycle?: string | null;
  lastPaidAt?: string | null;
  validUntil?: string | null;
  verificationStatus?: string | null;
}): MemberValiditySummary {
  if (opts.billingCycle === 'LIFETIME' && opts.verificationStatus === 'AUTHORIZED') {
    return {
      kind: 'LIFETIME',
      labelEn: 'Lifetime Active',
      labelBn: 'আজীবন সক্রিয়',
      badgeCls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
      needsPayment: false,
      canRenew: false,
    };
  }

  if (!opts.lastPaidAt && opts.verificationStatus !== 'AUTHORIZED') {
    return {
      kind: 'UNPAID',
      labelEn:
        opts.verificationStatus === 'PENDING_VERIFICATION'
          ? 'Payment under review'
          : opts.verificationStatus === 'REJECTED'
            ? 'Payment rejected — retry'
            : 'Fee unpaid',
      labelBn:
        opts.verificationStatus === 'PENDING_VERIFICATION'
          ? 'পেমেন্ট যাচাই চলছে'
          : opts.verificationStatus === 'REJECTED'
            ? 'পেমেন্ট বাতিল — পুনরায় দিন'
            : 'ফি বকেয়া',
      badgeCls:
        opts.verificationStatus === 'PENDING_VERIFICATION'
          ? 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]'
          : opts.verificationStatus === 'REJECTED'
            ? 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]'
            : 'bg-black/5 text-[var(--color-ink-soft)]',
      needsPayment: opts.verificationStatus !== 'PENDING_VERIFICATION',
      canRenew: opts.verificationStatus !== 'PENDING_VERIFICATION',
    };
  }

  if (opts.billingCycle === 'LIFETIME') {
    return {
      kind: 'LIFETIME',
      labelEn: 'Lifetime Active',
      labelBn: 'আজীবন সক্রিয়',
      badgeCls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
      needsPayment: false,
      canRenew: false,
    };
  }

  if (!opts.validUntil) {
    return {
      kind: 'ACTIVE',
      labelEn: 'Active',
      labelBn: 'সক্রিয়',
      badgeCls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
      needsPayment: false,
      canRenew: true,
    };
  }

  const end = new Date(opts.validUntil);
  const now = new Date();
  const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const dateStr = end.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  if (diffDays <= 0) {
    return {
      kind: 'EXPIRED',
      labelEn: `Expired (${dateStr})`,
      labelBn: `মেয়াদ শেষ (${dateStr})`,
      badgeCls: 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]',
      needsPayment: opts.verificationStatus !== 'PENDING_VERIFICATION',
      canRenew: opts.verificationStatus !== 'PENDING_VERIFICATION',
    };
  }

  if (diffDays <= 30) {
    return {
      kind: 'EXPIRING',
      labelEn: `Expiring in ${diffDays}d (${dateStr})`,
      labelBn: `মেয়াদ ${diffDays} দিন বাকি (${dateStr})`,
      badgeCls: 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
      needsPayment: false,
      canRenew: opts.verificationStatus !== 'PENDING_VERIFICATION',
    };
  }

  return {
    kind: 'ACTIVE',
    labelEn: `Valid until ${dateStr}`,
    labelBn: `মেয়াদ ${dateStr} পর্যন্ত`,
    badgeCls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
    needsPayment: false,
    canRenew: diffDays <= 60 && opts.verificationStatus !== 'PENDING_VERIFICATION',
  };
}

export function getPaymentBadge(verificationStatus?: string | null): {
  labelEn: string;
  labelBn: string;
  cls: string;
} {
  switch (verificationStatus) {
    case 'AUTHORIZED':
      return {
        labelEn: 'Payment Verified',
        labelBn: 'পেমেন্ট যাচাইকৃত',
        cls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
      };
    case 'PENDING_VERIFICATION':
      return {
        labelEn: 'Payment Under Review',
        labelBn: 'পেমেন্ট যাচাই চলছে',
        cls: 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
      };
    case 'REJECTED':
      return {
        labelEn: 'Payment Rejected',
        labelBn: 'পেমেন্ট বাতিল',
        cls: 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]',
      };
    default:
      return {
        labelEn: 'Fee Unpaid',
        labelBn: 'ফি বকেয়া',
        cls: 'bg-black/5 text-[var(--color-ink-soft)]',
      };
  }
}
