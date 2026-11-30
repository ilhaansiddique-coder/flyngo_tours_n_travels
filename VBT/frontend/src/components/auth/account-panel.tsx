'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  History,
  IdCard,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { MemberIdCardModal } from '@/components/member-id-card';
import { ManualPaymentBox, type ManualPaymentProof } from '@/components/payments/manual-payment-box';
import { clientApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { getMemberValidity, getPaymentBadge } from '@/lib/member-validity';
import { authHeaders, clearSession, getToken, type SessionUser } from '@/lib/session';
import { cn } from '@/lib/utils';

interface MemberPaymentRow {
  id: string;
  type: string;
  periodLabel?: string | null;
  amount: string | number;
  paymentChannel?: string | null;
  trxId?: string | null;
  verificationStatus: string;
  verificationNote?: string | null;
  verifiedAt?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  createdAt: string;
}

interface MembershipRow {
  id: string;
  memberId: string;
  fullName: string;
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
  bloodGroup?: string | null;
  mobile?: string | null;
  email?: string | null;
  profession?: string | null;
  photo?: string | null;
  adminNote?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  payments?: MemberPaymentRow[];
}

const STATUS_TEXT: Record<MembershipRow['status'], { en: string; bn: string; cls: string }> = {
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

export function AccountPanel() {
  const { lang } = useI18n();
  const bn = lang === 'bn';
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [members, setMembers] = useState<MembershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(Boolean(getToken()));

  const [payingMemberId, setPayingMemberId] = useState<string | null>(null);
  const [proof, setProof] = useState<ManualPaymentProof>(EMPTY_PROOF);
  const [payBusy, setPayBusy] = useState(false);
  const [payMsg, setPayMsg] = useState('');
  const [payErr, setPayErr] = useState('');
  const [cardMember, setCardMember] = useState<MembershipRow | null>(null);
  const [historyOpen, setHistoryOpen] = useState<Record<string, boolean>>({});

  const loadData = useCallback(() => {
    if (!authed) {
      setLoading(false);
      return;
    }
    Promise.allSettled([
      clientApi<SessionUser>('/auth/me', { headers: authHeaders() }),
      clientApi<MembershipRow[]>('/public/members/my', { headers: authHeaders() }),
    ]).then(([u, m]) => {
      if (u.status === 'fulfilled') setUser(u.value);
      if (m.status === 'fulfilled') setMembers(m.value);
      setLoading(false);
    });
  }, [authed]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const logout = () => {
    clearSession();
    setAuthed(false);
    setUser(null);
    setMembers([]);
    router.push('/login');
  };

  const submitFeePayment = async (m: MembershipRow) => {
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
          ref: m.memberId,
          type: m.lastPaidAt ? 'RENEWAL' : 'INITIAL',
          paymentCategory: proof.paymentCategory,
          paymentChannel: proof.paymentChannel,
          accountPaidTo: proof.accountPaidTo,
          senderAccount: proof.senderAccount || undefined,
          trxId: proof.trxId.trim() || undefined,
          receipt: proof.receipt || undefined,
        }),
      });
      setPayMsg(
        bn
          ? 'পেমেন্ট প্রমাণ জমা হয়েছে। অ্যাডমিন যাচাইয়ের পর আপনার সদস্যপদের মেয়াদ আপডেট হবে।'
          : 'Payment proof submitted! Your validity will update once verified by the admin team.',
      );
      setPayingMemberId(null);
      setProof(EMPTY_PROOF);
      loadData();
    } catch (err) {
      setPayErr((err as Error).message);
    } finally {
      setPayBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
        <Loader2 size={18} className="animate-spin" /> {bn ? 'লোড হচ্ছে…' : 'Loading…'}
      </div>
    );
  }

  if (!authed || !user) {
    return (
      <div className="rounded-2xl border border-black/5 bg-white p-10 text-center shadow-[var(--shadow-card)]">
        <UserRound size={44} className="mx-auto text-[var(--color-primary)]" />
        <h1 className="mt-4 text-2xl font-bold">{bn ? 'সাইন ইন প্রয়োজন' : 'Sign in required'}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-ink-soft)]">
          {bn
            ? 'আপনার আবেদনের স্থিতি ও প্রোফাইল দেখতে সাইন ইন করুন।'
            : 'Sign in to view your profile and application status.'}
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          {bn ? 'সাইন ইন করুন' : 'Sign in'}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary-lighter)]">
            <span className="text-xl font-bold text-[var(--color-primary)]">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm text-[var(--color-ink-soft)]">
              {user.email}{user.phone ? ` • ${user.phone}` : ''}
            </p>
            <span className="mt-1 inline-block rounded-full bg-[var(--color-royal-light)] px-3 py-0.5 text-xs font-bold text-[var(--color-royal)]">
              {user.role}
            </span>
            {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
              <Link
                href="/admin"
                className="mt-1 ml-2 inline-block rounded-full bg-[var(--color-royal)] px-3 py-0.5 text-xs font-bold text-white hover:bg-[var(--color-royal-dark)]"
              >
                {bn ? 'অ্যাডমিন ড্যাশবোর্ড →' : 'Admin Dashboard →'}
              </Link>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]"
        >
          <LogOut size={16} /> {bn ? 'সাইন আউট' : 'Sign out'}
        </button>
      </div>

      <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{bn ? 'আমার সদস্যপদ' : 'My memberships'}</h2>
          <Link href="/membership" className="text-sm font-semibold text-[var(--color-royal)] hover:underline">
            {bn ? '+ নতুন আবেদন' : '+ New application'}
          </Link>
        </div>

        {payMsg ? (
          <div className="mt-4 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary-light)]/40 px-4 py-3 text-sm font-semibold text-[var(--color-primary-dark)]">
            {payMsg}
          </div>
        ) : null}

        {members.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--color-ink-soft)]">
            {bn ? 'কোনো আবেদন পাওয়া যায়নি।' : 'No applications yet.'}
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {members.map((m) => {
              const s = STATUS_TEXT[m.status];
              const payBadge = getPaymentBadge(m.verificationStatus);
              const validity = getMemberValidity(m);
              const feeNum = Number(m.fee || 0);
              const isPayingThis = payingMemberId === m.memberId;
              const showPayBtn = m.status !== 'REJECTED' && feeNum > 0 && (validity.needsPayment || validity.canRenew);
              const showHistory = Boolean(historyOpen[m.memberId]);

              return (
                <div key={m.memberId} className="rounded-2xl border border-black/10 bg-[var(--color-mist)]/60 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-base font-bold text-[var(--color-royal)]">{m.memberId}</p>
                      <p className="text-sm font-semibold text-[var(--color-ink)]">
                        {bn ? m.categoryLabelBn || m.category : m.categoryLabelEn || m.category}
                        {feeNum > 0 ? ` • ৳${feeNum.toLocaleString()}` : ''}
                        {m.billingCycle === 'LIFETIME' ? ` (${bn ? 'এককালীন' : 'One-time'})` : ` (${bn ? 'বাৎসরিক' : 'Annual'})`}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {bn ? 'আবেদন:' : 'Applied:'} {new Date(m.createdAt).toLocaleDateString()}
                        {m.lastPaidAt ? ` • ${bn ? 'সর্বশেষ পরিশোধ:' : 'Last paid:'} ${new Date(m.lastPaidAt).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={cn('rounded-full px-3 py-1 text-xs font-bold', s.cls)}>
                        {bn ? s.bn : s.en}
                      </span>
                      <span className={cn('rounded-full px-3 py-1 text-xs font-bold', payBadge.cls)}>
                        {bn ? payBadge.labelBn : payBadge.labelEn}
                      </span>
                      <span className={cn('rounded-full px-3 py-1 text-xs font-bold', validity.badgeCls)}>
                        {bn ? validity.labelBn : validity.labelEn}
                      </span>
                    </div>
                  </div>

                  {m.adminNote || m.verificationNote ? (
                    <div className="mt-3 rounded-xl bg-white px-3.5 py-2.5 text-xs text-[var(--color-ink-soft)]">
                      {m.adminNote ? <p><strong>{bn ? 'কমিটি নোট:' : 'Committee note:'}</strong> {m.adminNote}</p> : null}
                      {m.verificationNote ? <p><strong>{bn ? 'পেমেন্ট নোট:' : 'Payment note:'}</strong> {m.verificationNote}</p> : null}
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {m.status === 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => setCardMember(m)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-royal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-royal-dark)]"
                      >
                        <IdCard size={14} /> {bn ? 'সদস্য আইডি কার্ড' : 'View / Print ID Card'}
                      </button>
                    ) : null}

                    {showPayBtn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPayErr('');
                          setPayMsg('');
                          setProof(EMPTY_PROOF);
                          setPayingMemberId(isPayingThis ? null : m.memberId);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)]"
                      >
                        {m.lastPaidAt ? <RefreshCw size={14} /> : <CreditCard size={14} />}
                        {isPayingThis
                          ? bn ? 'বাতিল করুন' : 'Cancel Payment'
                          : m.lastPaidAt
                            ? bn ? `সদস্যপদ নবায়ন করুন (৳${feeNum.toLocaleString()})` : `Renew Membership (৳${feeNum.toLocaleString()})`
                            : bn ? `সদস্য ফি পরিশোধ করুন (৳${feeNum.toLocaleString()})` : `Pay Membership Fee (৳${feeNum.toLocaleString()})`}
                      </button>
                    ) : null}

                    {m.payments && m.payments.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setHistoryOpen((p) => ({ ...p, [m.memberId]: !showHistory }))}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                      >
                        <History size={14} />
                        {bn ? `পেমেন্ট ইতিহাস (${m.payments.length})` : `Payment History (${m.payments.length})`}
                      </button>
                    ) : null}
                  </div>

                  {isPayingThis ? (
                    <div className="mt-4 rounded-2xl border border-black/10 bg-white p-4">
                      <ManualPaymentBox
                        amountLabel={`৳${feeNum.toLocaleString('en-US')}`}
                        value={proof}
                        required
                        onChange={setProof}
                        onError={setPayErr}
                      />
                      {payErr ? <p className="mt-3 text-xs font-semibold text-[var(--color-crimson)]">{payErr}</p> : null}
                      <div className="mt-4 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPayingMemberId(null)}
                          className="rounded-xl border border-black/10 px-4 py-2 text-xs font-semibold text-[var(--color-ink-soft)]"
                        >
                          {bn ? 'বন্ধ করুন' : 'Close'}
                        </button>
                        <button
                          type="button"
                          onClick={() => submitFeePayment(m)}
                          disabled={payBusy}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
                        >
                          {payBusy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                          {bn ? 'পেমেন্ট প্রমাণ জমা দিন' : 'Submit Payment Proof'}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {showHistory && m.payments && m.payments.length > 0 ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-black/5 bg-white p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                        {bn ? 'পেমেন্ট লেজার' : 'Fee & Renewal Ledger'}
                      </p>
                      {m.payments.map((p) => {
                        const pb = getPaymentBadge(p.verificationStatus);
                        return (
                          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2 text-xs">
                            <div>
                              <p className="font-semibold text-[var(--color-ink)]">
                                {p.type === 'RENEWAL' ? (bn ? 'নবায়ন' : 'Renewal') : bn ? 'প্রাথমিক ফি' : 'Initial Fee'}
                                {p.periodLabel ? ` (${p.periodLabel})` : ''} • ৳{Number(p.amount).toLocaleString()}
                              </p>
                              <p className="text-[var(--color-ink-muted)]">
                                {p.paymentChannel || 'Manual'}
                                {p.trxId ? ` • TrxID: ${p.trxId}` : ''} • {new Date(p.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <span className={cn('rounded-full px-2.5 py-0.5 font-bold', pb.cls)}>
                              {bn ? pb.labelBn : pb.labelEn}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {cardMember ? (
        <MemberIdCardModal member={cardMember} bn={bn} onClose={() => setCardMember(null)} />
      ) : null}
    </div>
  );
}
