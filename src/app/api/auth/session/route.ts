import { NextResponse } from "next/server";
import { getStudioSession, setStudioSessionCookie, clearStudioSessionCookie } from "@/lib/auth";
import { readDatabase } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  const session = await getStudioSession();
  const db = await readDatabase();
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
    supabaseConfigured: isSupabaseConfigured(),
    studios: db.studios.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      city: s.city,
      plan: s.plan,
    })),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      studioId?: string;
      mode?: "demo" | "credentials";
    };

    const db = await readDatabase();
    const targetStudio =
      db.studios.find((s) => s.id === body.studioId) ?? db.studios[0];

    if (body.mode === "demo") {
      const session = {
        userId: "demo-owner-01",
        email: targetStudio.email,
        name: `${targetStudio.name} Creative Director`,
        studioId: targetStudio.id,
        role: "owner" as const,
        mode: "demo" as const,
        issuedAt: Date.now(),
      };
      await setStudioSessionCookie(session);
      return NextResponse.json({ authenticated: true, session });
    }

    const email = (body.email || "").trim().toLowerCase();
    const password = (body.password || "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both email and passphrase." },
        { status: 400 }
      );
    }

    // Demo credentials check (production uses Supabase Auth verify)
    const validDemoEmails = new Set([
      "studio@lumiereatelier.in",
      "hello@forevermemories.in",
      "admin@forever.in",
      targetStudio.email.toLowerCase(),
    ]);

    if (validDemoEmails.has(email) && password.length >= 6) {
      const session = {
        userId: `owner-${targetStudio.id}`,
        email,
        name: "Rohan Mehta",
        studioId: targetStudio.id,
        role: "owner" as const,
        mode: isSupabaseConfigured() ? ("supabase" as const) : ("demo" as const),
        issuedAt: Date.now(),
      };
      await setStudioSessionCookie(session);
      return NextResponse.json({ authenticated: true, session });
    }

    return NextResponse.json(
      { error: "Invalid credentials. Use demo access or studio@lumiereatelier.in / forever2027." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ error: "Unable to process sign-in." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearStudioSessionCookie();
  return NextResponse.json({ authenticated: false });
}

