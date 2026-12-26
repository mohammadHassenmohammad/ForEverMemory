"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

/**
 * Refined ambient harmonic drone inspired by a warm acoustic tanpura / concert pad.
 * Never autoplays — strictly activates after explicit user click.
 */
export default function AudioAmbience({
  variant = "dark",
  label = true,
}: {
  variant?: "dark" | "light";
  label?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopAudio = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (masterGainRef.current && ctxRef.current) {
      const now = ctxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.7);
      const ctx = ctxRef.current;
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 750);
      ctxRef.current = null;
      masterGainRef.current = null;
    }
    setPlaying(false);
  };

  const startAudio = async () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 1.8);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      filter.Q.setValueAtTime(0.9, ctx.currentTime);

      filter.connect(master);
      master.connect(ctx.destination);

      const freqs = [146.83, 220.0, 293.66, 369.99];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx < 2 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);
        oscGain.gain.setValueAtTime(idx < 2 ? 0.42 : 0.12, ctx.currentTime);
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
      });

      const notes = [440, 493.88, 554.37, 587.33, 659.25, 739.99];
      let step = 0;
      const playChime = () => {
        if (!ctxRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        step += 1;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 4.0);
      };

      playChime();
      timerRef.current = window.setInterval(playChime, 4200);

      ctxRef.current = ctx;
      masterGainRef.current = master;
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    if (playing) stopAudio();
    else void startAudio();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? "Mute wedding ambiance" : "Play wedding ambiance"}
      aria-pressed={playing}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-full border px-3 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors cursor-pointer ${
        variant === "dark"
          ? "border-white/30 bg-black/25 text-[#FAF7F0] hover:border-[#D6BC91] hover:text-[#D6BC91]"
          : "border-hairline bg-pure text-charcoal hover:border-champagne hover:text-burgundy"
      }`}
    >
      {playing ? (
        <Volume2 className="h-3.5 w-3.5 text-champagne" />
      ) : (
        <VolumeX className="h-3.5 w-3.5 opacity-80" />
      )}
      {label && <span>{playing ? "Sound On" : "Sound Off"}</span>}
    </button>
  );
}
