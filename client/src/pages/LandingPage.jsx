import { Link } from 'react-router-dom';
import {
  HeartHandshake,
  ShieldCheck,
  Truck,
  BarChart3,
  UtensilsCrossed,
  Building2,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Food<span className="text-emerald-600">Bridge</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-emerald-100 ring-1 ring-white/20">
              Surplus Food Donation &amp; NGO Connect
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Don&apos;t Waste Food.
              <br />
              <span className="text-emerald-300">Share Hope.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              FoodBridge connects restaurants, hotels, hostels, caterers, and event organizers
              with verified NGOs to rescue surplus food safely — with real pickup tracking,
              accountability logs, and verified community impact metrics.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-800 shadow-lg transition hover:bg-emerald-50"
              >
                Donate Surplus Food <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Three Roles */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            One platform, three trusted roles
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Every handoff is tracked from surplus listing to community distribution.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Donors</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Restaurants, hotels, hostels, individuals, and event organizers post surplus meals — with optional event linking.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Upload meal photos &amp; safety details</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Approve NGO requests &amp; confirm handover</li>
            </ul>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Verified NGOs</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Discover available donations by city and food type, request servings, schedule pickups, and confirm distribution.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-blue-600" /> Verification gate protects community trust</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-blue-600" /> Log beneficiaries reached per pickup</li>
            </ul>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">Admins</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Inspect NGO registration documents, approve or reject applications with reasons, and audit all platform actions.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-purple-600" /> Immutable audit logs &amp; expiry tracking</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-purple-600" /> Impact counted only after handover</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Lifecycle Strip */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Document-Verified NGOs</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Only admin-verified NGOs can claim food. Pending accounts can browse safely while under review.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-6 w-6 shrink-0 text-indigo-600" />
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Pickup-to-Distribution Tracking</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Schedule pickup times, confirm collection &amp; handover, and record exact beneficiaries fed.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BarChart3 className="mt-0.5 h-6 w-6 shrink-0 text-teal-600" />
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">Honest Impact Analytics</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Unclaimed food stays logged as expired, and impact counts only confirmed completed handovers.
                </p>
              </div>
            </div>
          </div>

          {/* Food Safety Disclaimer */}
          <div className="mt-10 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p>
              <strong>Food Safety Notice:</strong> FoodBridge collects preparation time, storage
              instructions, best-before deadlines, and allergen notes, but does{' '}
              <strong>not</strong> automatically certify food as safe for consumption. Donors and
              NGOs remain responsible for hygiene, proper temperature control, and physical safety
              checks during handover and distribution.
            </p>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} FoodBridge — Don&apos;t Waste Food. Share Hope.</p>
        <p>MERN Full-Stack Platform · JWT · Zod · MongoDB</p>
      </footer>
    </div>
  );
}
