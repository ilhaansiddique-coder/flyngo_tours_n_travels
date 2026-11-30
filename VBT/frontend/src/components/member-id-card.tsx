'use client';

import { Printer, ShieldCheck, X } from 'lucide-react';
import { QrCodeBox } from '@/components/qr-code-box';
import { getMemberValidity } from '@/lib/member-validity';
import { cn } from '@/lib/utils';

export interface MemberCardData {
  memberId: string;
  fullName: string;
  category: string;
  categoryLabelEn?: string | null;
  categoryLabelBn?: string | null;
  status: string;
  billingCycle?: string | null;
  lastPaidAt?: string | null;
  validUntil?: string | null;
  verificationStatus?: string | null;
  bloodGroup?: string | null;
  mobile?: string | null;
  profession?: string | null;
  photo?: string | null;
  approvedAt?: string | null;
  createdAt?: string | null;
}

export function MemberIdCardModal({
  member,
  bn = false,
  onClose,
}: {
  member: MemberCardData;
  bn?: boolean;
  onClose: () => void;
}) {
  const validity = getMemberValidity(member);
  const photoHref = member.photo && /^data:image/.test(member.photo) ? member.photo : null;
  const verifyValue =
    typeof window !== 'undefined'
      ? `${window.location.origin}/VBT/membership?ref=${encodeURIComponent(member.memberId)}`
      : member.memberId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm print:static print:block print:bg-white print:p-0 print:backdrop-blur-none">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl print:max-w-md print:shadow-none">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <h3 className="text-lg font-bold text-[var(--color-ink)]">
            {bn ? 'অফিসিয়াল সদস্য আইডি কার্ড' : 'Official Member ID Card'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-royal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-royal-dark)]"
            >
              <Printer size={14} /> {bn ? 'প্রিন্ট / PDF' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[var(--color-primary-dark)] to-[var(--color-royal)] px-5 py-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/80">
                  Volunteer Bangladesh Trust
                </p>
                <p className="text-base font-bold">
                  {bn ? 'সদস্য পরিচয়পত্র' : 'Official Membership Card'}
                </p>
              </div>
              <ShieldCheck size={24} className="text-white/90" />
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-start gap-4">
              {photoHref ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoHref}
                  alt={member.fullName}
                  className="h-24 w-20 shrink-0 rounded-xl border border-black/10 object-cover"
                />
              ) : (
                <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[var(--color-mist)] text-2xl font-bold text-[var(--color-primary-dark)]">
                  {(member.fullName || '?').trim().slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-royal)]">
                  {member.memberId}
                </p>
                <h4 className="mt-0.5 truncate text-lg font-bold text-[var(--color-ink)]">
                  {member.fullName}
                </h4>
                <p className="text-xs font-semibold text-[var(--color-primary-dark)]">
                  {bn ? member.categoryLabelBn || member.category : member.categoryLabelEn || member.category}
                </p>
                {member.profession ? (
                  <p className="mt-0.5 truncate text-xs text-[var(--color-ink-soft)]">{member.profession}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      member.status === 'APPROVED'
                        ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
                        : 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
                    )}
                  >
                    {member.status}
                  </span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', validity.badgeCls)}>
                    {bn ? validity.labelBn : validity.labelEn}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 border-t border-black/10 pt-4">
              <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[var(--color-ink-muted)]">
                    {bn ? 'রক্তের গ্রুপ' : 'Blood Group'}
                  </p>
                  <p className="font-semibold text-[var(--color-ink)]">{member.bloodGroup || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[var(--color-ink-muted)]">
                    {bn ? 'মোবাইল' : 'Mobile'}
                  </p>
                  <p className="font-semibold text-[var(--color-ink)]">{member.mobile || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[var(--color-ink-muted)]">
                    {bn ? 'ইস্যু তারিখ' : 'Issued'}
                  </p>
                  <p className="font-semibold text-[var(--color-ink)]">
                    {new Date(member.approvedAt || member.createdAt || Date.now()).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[var(--color-ink-muted)]">
                    {bn ? 'ধরন' : 'Cycle'}
                  </p>
                  <p className="font-semibold text-[var(--color-ink)]">
                    {member.billingCycle === 'LIFETIME' ? (bn ? 'আজীবন' : 'Lifetime') : bn ? 'বাৎসরিক' : 'Annual'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-center">
                <QrCodeBox value={verifyValue} size={76} />
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Scan to verify
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
