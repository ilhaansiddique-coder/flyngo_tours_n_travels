'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Loader2, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { ManualPaymentBox, type ManualPaymentProof } from '@/components/payments/manual-payment-box';
import { clientApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { getMemberValidity, getPaymentBadge } from '@/lib/member-validity';
import { cn } from '@/lib/utils';

interface StatusResult {
  id: string;
  memberId: string;
  fullName?: string;
  category: string;
  categoryLabelEn?: string;
  categoryLabelBn?: string;
  fee?: string | number | null;
  billingCycle?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  verificationStatus?: string | null;
  verificationNote?: string | null;
  paymentChannel?: string | null;
  trxId?: string | null;
  lastPaidAt?: string | null;
  validUntil?: string | null;
  adminNote?: string | null;
  createdAt: string;
}

const BADGE: Record<StatusResult['status'], { en: string; bn: string; cls: string }> = {
  APPROVED: { en: 'Approved', bn: 'অনুমোদিত', cls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]' },
  REJECTED: { en: 'Rejected', bn: 'বাতিল', cls: 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]' },
  PENDING: { en: 'Pending review', bn: 'বিবেচনাধীন', cls: 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]' },
};

const EMPTY_PROOF: ManualPaymentProof = {
  paymentCategory: 'MOBILE_BANKING',
  paymentChannel: '',
  accountPaidTo: '',
  senderAccount: '',
  trxId: '',
  receipt: '',
  receiptName: '',
};

export function StatusTracker() {
  const { lang } = useI18n();
  const bn = lang === 'bn';
  const [ref, setRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StatusResult | null>(null);
  const [error, setError] = useState('');
  const [showPay, setShowPay] = useState(false);
  const [proof, setProof] = useState<ManualPaymentProof>(EMPTY_PROOF);
  const [payBusy, setPayBusy] = useState(false);
  const [payMsg, setPayMsg] = useState('');
  const [payErr, setPayErr] = useState('');

  const lookupRef = useCallback(async (targetRef: string) => {
    const clean = targetRef.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await clientApi<StatusResult>(`/public/members/status/${encodeURIComponent(clean)}`);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qp = new URLSearchParams(window.location.search).get('ref');
    if (qp?.trim()) {
      setRef(qp.trim());
      lookupRef(qp.trim());
    }
  }, [lookupRef]);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowPay(false);
    setPayMsg('');
    setPayErr('');
    await lookupRef(ref);
  };

  const submitFee = async () => {
    if (!result) return;
    setPayErr('');
    setPayMsg('');
    if (!proof.trxId.trim() && !proof.receipt) {
      setPayErr(bn ? 'দয়া করে TrxID দিন অথবা রসিদ আপলোড করুন।' : 'Please enter TrxID or upload your payment receipt.');
      return;
    }
    setPayBusy(true);
    try {
      await clientApi('/public/members/pay', {
        method: 'POST',
        body: JSON.stringify({
          ref: result.memberId,
          type: result.lastPaidAt ? 'RENEWAL' : 'INITIAL',
          paymentCategory: proof.paymentCategory,
          paymentChannel: proof.paymentChannel,
          accountPaidTo: proof.accountPaidTo,
          senderAccount: proof.senderAccount || undefined,
          trxId: proof.trxId.trim() || undefined,
          receipt: proof.receipt || undefined,
        }),
      });
      setShowPay(false);
      setProof(EMPTY_PROOF);
      setPayMsg(
        bn
          ? 'পেমেন্ট প্রমাণ জমা হয়েছে! অ্যাডমিন যাচাইয়ের পর স্ট্যাটাস আপডেট হবে।'
          : 'Payment proof submitted! Status will update after admin verification.',
      );
      await lookupRef(result.memberId);
    } catch (err) {
      setPayErr((err as Error).message);
    } finally {
      setPayBusy(false);
    }
  };

  const validity = result ? getMemberValidity(result) : null;
  const payBadge = result ? getPaymentBadge(result.verificationStatus) : null;
  const feeNum = result ? Number(result.fee || 0) : 0;

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
      <h3 className="text-lg font-bold">{bn ? 'আবেদনের অবস্থা জানুন' : 'Check Application & Fee Status'}</h3>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        {bn
          ? 'আপনার সদস্য রেফারেন্স নম্বর (যেমন VBT-XXXXXX) লিখুন — অনুমোদন, পেমেন্ট এবং মেয়াদ দেখুন।'
          : 'Enter your member reference (e.g. VBT-XXXXXX) to view status, validity, or submit fee payment.'}
      </p>

      <form onSubmit={check} className="mt-4 flex gap-2">
        <input
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          placeholder="VBT-XXXXXX"
          required
          className="flex-1 rounded-xl border border-black/10 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-royal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-royal-dark)] disabled:opacity-60"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
          {bn ? 'খুঁজুন' : 'Check'}
        </button>
      </form>

      {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}
      {payMsg ? (
        <p className="mt-3 rounded-xl bg-[var(--color-primary-light)]/50 px-3 py-2 text-xs font-semibold text-[var(--color-primary-dark)]">
          {payMsg}
        </p>
      ) : null}

      {result && validity && payBadge ? (
        <div className="mt-4 space-y-3 rounded-xl border border-black/10 bg-[var(--color-mist)] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-royal)]">
                {result.memberId}
              </p>
              {result.fullName ? (
                <p className="text-sm font-bold text-[var(--color-ink)]">{result.fullName}</p>
              ) : null}
              <p className="text-xs font-semibold text-[var(--color-ink-soft)]">
                {bn ? result.categoryLabelBn || result.category : result.categoryLabelEn || result.category}
                {feeNum > 0 ? ` • ৳${feeNum.toLocaleString()}` : ''}
              </p>
            </div>
            <span className={cn('rounded-full px-3 py-1 text-xs font-bold', BADGE[result.status].cls)}>
              {bn ? BADGE[result.status].bn : BADGE[result.status].en}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', payBadge.cls)}>
              {bn ? payBadge.labelBn : payBadge.labelEn}
            </span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', validity.badgeCls)}>
              {bn ? validity.labelBn : validity.labelEn}
            </span>
          </div>

          {result.adminNote ? (
            <p className="text-xs text-[var(--color-ink-soft)]">{result.adminNote}</p>
          ) : null}

          {result.status !== 'REJECTED' && feeNum > 0 && (validity.needsPayment || validity.canRenew) ? (
            <button
              type="button"
              onClick={() => {
                setPayErr('');
                setShowPay((v) => !v);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)]"
            >
              {result.lastPaidAt ? <RefreshCw size={14} /> : <CreditCard size={14} />}
              {showPay
                ? bn ? 'বন্ধ করুন' : 'Hide Payment Form'
                : result.lastPaidAt
                  ? bn ? `সদস্যপদ নবায়ন করুন (৳${feeNum.toLocaleString()})` : `Renew Fee Now (৳${feeNum.toLocaleString()})`
                  : bn ? `এখনই সদস্য ফি পরিশোধ করুন (৳${feeNum.toLocaleString()})` : `Submit Fee Payment Now (৳${feeNum.toLocaleString()})`}
            </button>
          ) : null}

          {showPay ? (
            <div className="rounded-xl border border-black/10 bg-white p-3">
              <ManualPaymentBox
                amountLabel={`৳${feeNum.toLocaleString('en-US')}`}
                value={proof}
                required
                onChange={setProof}
                onError={setPayErr}
              />
              {payErr ? <p className="mt-2 text-xs font-semibold text-[var(--color-crimson)]">{payErr}</p> : null}
              <button
                type="button"
                onClick={submitFee}
                disabled={payBusy}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
              >
                {payBusy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                {bn ? 'জমা দিন' : 'Submit Payment Proof'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
