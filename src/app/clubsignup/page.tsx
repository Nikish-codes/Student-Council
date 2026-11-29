import type { Metadata } from "next";
import Link from "next/link";
import { getClubs, getClubCategories, getCouncil } from "@/lib/content";
import {
  CLUB_REGISTRATIONS_OPEN,
  clubContact,
  type ClubContact,
} from "@/lib/club-signup";
import { ClubSignupDirectory } from "./signup-directory";

export const revalidate = 300;
export const metadata: Metadata = {
  title: CLUB_REGISTRATIONS_OPEN
    ? "Join a club · Woxsen Student Council"
    : "Club registrations closed · Woxsen Student Council",
  description: CLUB_REGISTRATIONS_OPEN
    ? "Find your club at Woxsen. Browse student clubs and sign up in one place."
    : "Club registrations are closed for this tenure. Find the email of a club or its president and ask if they need help.",
  alternates: { canonical: "https://www.woxsenstudentcouncil.in/clubsignup" },
};

export default async function ClubSignupPage() {
  const [clubs, categories, council] = await Promise.all([
    getClubs(),
    getClubCategories(),
    getCouncil(),
  ]);
  const contacts: Record<string, ClubContact> = Object.fromEntries(
    clubs.map((club) => [
      club.slug,
      clubContact(
        club,
        council.filter((member) => member.clubId === String(club.id)),
      ),
    ]),
  );
  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 border-b border-line/10 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 text-sm font-medium"
          >
            <span
              aria-hidden
              className="brand-crest h-9 w-9 shrink-0 bg-current"
            />
            <span>
              Woxsen{" "}
              <span className="block text-xs text-muted sm:inline sm:text-sm">
                Student Council
              </span>
            </span>
          </Link>
          <Link
            href="/clubs"
            className="text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            Explore clubs
          </Link>
        </header>
        {CLUB_REGISTRATIONS_OPEN ? (
          <div className="pb-4 pt-6 sm:pt-8">
            <h1 className="display text-3xl leading-tight sm:text-4xl">
              Find your club<span className="text-accent">.</span>
            </h1>
            <p className="mt-2 text-sm text-muted sm:text-base">
              A new interest. Your kind of people. Apply here.
            </p>
            <p className="mt-3 text-sm font-semibold text-accent">
              You can only click &ldquo;Apply now&rdquo; for a maximum of{" "}
              <strong>2 clubs</strong>. Be mindful!
            </p>
          </div>
        ) : (
          <div className="pb-4 pt-6 sm:pt-8">
            <h1 className="display text-3xl leading-tight sm:text-4xl">
              Club registrations are closed
              <span className="text-accent">.</span>
            </h1>
            <p className="mt-2 max-w-[65ch] text-sm text-muted sm:text-base">
              Registrations for the 2026–27 tenure are closed, so clubs are not
              taking new applications.
            </p>
            <p className="mt-3 max-w-[65ch] text-sm font-semibold text-accent">
              Still want to be part of a club? Email the club or its president.
              Ask if they need any help, and tell them what you can offer.
            </p>
          </div>
        )}
        <ClubSignupDirectory
          clubs={clubs}
          categories={categories}
          contacts={contacts}
        />
        <footer className="py-6 text-xs text-muted">
          Woxsen Student Council · 2026–27
        </footer>
      </div>
    </main>
  );
}
