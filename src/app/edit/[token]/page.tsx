import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Link2 } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";
import { EditProfileForm } from "@/components/edit/EditProfileForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit your listing",
  robots: {
    index: false,
    follow: false,
  },
};

interface EditListingPageProps {
  params: Promise<{ token: string }>;
}

export default async function EditListingPage({ params }: EditListingPageProps) {
  const { token } = await params;
  const trimmedToken = token.trim();

  const supabase = createPublicClient();
  let profile = null;

  if (supabase && trimmedToken.length >= 24) {
    const { data, error } = await supabase.rpc("get_profile_by_edit_token", {
      p_token: trimmedToken,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      profile = data[0];
    }
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="liquid-glass-card rounded-2xl p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Link2 className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Edit link not found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            This private link may be incomplete or no longer active. Please
            contact the KingdomLink team if you need a fresh edit link for your
            listing.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-transform duration-150 ease-out hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to directory</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 space-y-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to directory</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Edit your listing
        </h1>
      </div>

      <EditProfileForm token={trimmedToken} profile={profile} />
    </div>
  );
}
