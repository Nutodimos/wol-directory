import Link from "next/link";
import { MapPin } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { OrvilynCredit } from "@/components/OrvilynCredit";
import { CHURCH_LOCATION } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="hidden border-t border-slate-200 bg-white md:block">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-3">
            <BrandLogo />
            <p className="flex items-start gap-2 text-sm text-slate-600">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <span>{CHURCH_LOCATION}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900">
              Explore
            </Link>
            <Link href="/join" className="hover:text-slate-900">
              Get Listed
            </Link>
            <Link href="/request" className="hover:text-slate-900">
              Request a Service
            </Link>
            <Link href="/admin" className="text-slate-400 hover:text-slate-700">
              Admin
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-slate-100 pt-6 text-xs leading-relaxed text-slate-500 md:flex-row md:items-end">
          <p className="max-w-3xl">
            Community Note: Business listings are shared by RCCG Well of Life
            Youth Church members and reviewed by youth executives before they
            appear here. All bookings, pricing, and conversations happen
            directly between members via WhatsApp or phone.
          </p>
          <div className="shrink-0">
            <OrvilynCredit />
          </div>
        </div>
      </div>
    </footer>
  );
}
