"use client";

import { useState } from "react";
import { Lock } from "lucide-react";

export default function PasswordGate({
  slug,
  coupleDisplay,
  displayDate,
  heroImage,
}: {
  slug: string;
  coupleDisplay: string;
  displayDate: string;
  heroImage: string;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/weddings/${slug}/verify-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "Incorrect passphrase.");
      } else {
        window.location.reload();
      }
    } catch {
      setError("Connection issue. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center gradient-burgundy-noir px-5 text-[#FAF7F0] overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={heroImage}
        alt={coupleDisplay}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover opacity-22"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#181214]/92 via-[#2B151D]/78 to-[#181214]/88" />

      <div className="relative z-10 w-full max-w-md rounded-[2px] border border-[#D6BC91]/35 bg-[#1C1216]/94 p-8 sm:p-11 text-center shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)]">
        <div className="wax-seal mx-auto h-12 w-12">
          <Lock className="h-5 w-5 text-[#D6BC91]" />
        </div>
        <p className="mt-5 editorial-kicker text-[#D6BC91]">
          Private Wedding Heirloom
        </p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-light text-[#FAF7F0]">
          {coupleDisplay}
        </h1>
        <p className="mt-2 text-xs uppercase tracking-[0.22em] text-[#FAF7F0]/65">
          {displayDate}
        </p>
        <div className="gold-rule mx-auto my-6 w-24" />
        <p className="text-sm text-[#FAF7F0]/78 leading-relaxed">
          Enter the invitation passphrase shared by the family to unlock their memories.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter passphrase"
            aria-label="Invitation passphrase"
            required
            className="lux-input-dark text-center tracking-[0.14em]"
          />
          {error && <p className="text-xs text-[#E8B4AE]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="btn-sheen w-full cursor-pointer rounded-full bg-[#FAF7F0] py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-[#211D1A] transition-colors hover:bg-[#D6BC91] disabled:opacity-60"
          >
            {loading ? "Opening..." : "Unlock Celebration"}
          </button>
        </form>
      </div>
    </div>
  );
}
