import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { MembershipForm } from "@/components/membership-form";
import { StatusTracker } from "@/components/status-tracker";
import { getServerLang } from "@/lib/server-lang";

export default async function MembershipPage() {
  const lang = await getServerLang();
  const bn = lang === "bn";

  return (
    <>
      <PageHero
        title={bn ? "সদস্য আবেদন" : "Membership Application"}
        subtitle={
          bn
            ? "দাতা সদস্য, সাধারণ সদস্য, আজীবন সদস্য অথবা স্বেচ্ছাসেবক — আপনার পছন্দের শ্রেণিতে আবেদন করুন। অনুমোদনের পর সদস্য ফি প্রদান করুন।"
            : "Apply as a Donor, General, Lifetime Member or Volunteer. Your application is reviewed by the membership committee before approval. Pay your membership fee only after approval."
        }
      />

      <section className="section-pad bg-[var(--color-mist)]">
        <div className="container-site grid gap-8 lg:grid-cols-[1fr_360px]">
          <MembershipForm />
          <div className="space-y-6">
            <StatusTracker />
            <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-lg font-bold">
                {bn ? "প্রয়োজনীয় তথ্য" : "Good to know"}
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-[var(--color-ink-soft)]">
                <li className="flex gap-2">
                  <span className="text-[var(--color-primary)]">•</span>
                  {bn
                    ? "সদস্যপদের ধরন বেছে বর্তমান ফি দেখুন। আবেদনের সাথে আপনার ফি সংরক্ষিত হবে।"
                    : "Select a membership type to see its current fee. Your fee is saved with your application."}
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-primary)]">•</span>
                  {bn
                    ? "আপনি আবেদনের সময় অথবা অনুমোদনের পর আপনার VBT রেফারেন্স / অ্যাকাউন্ট পোর্টাল থেকে ফি পরিশোধ ও নবায়ন করতে পারবেন।"
                    : "Pay your fee during application or later via the Status Tracker or Member Portal using your VBT reference."}
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-primary)]">•</span>
                  {bn
                    ? "অনুমোদনের পর আপনি অ্যাকাউন্ট পোর্টাল থেকে অফিসিয়াল সদস্য আইডি কার্ড দেখতে ও প্রিন্ট করতে পারবেন।"
                    : "Once approved, view and print your official Member ID Card from your Account Portal."}
                </li>
                <li className="flex gap-2">
                  <span className="text-[var(--color-primary)]">•</span>
                  <Link
                    href="/account"
                    className="font-semibold text-[var(--color-royal)] underline"
                  >
                    {bn
                      ? "সদস্য পোর্টাল খুলুন (ফি ও আইডি কার্ড) →"
                      : "Open Member Portal (Pay Fee & ID Card) →"}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
