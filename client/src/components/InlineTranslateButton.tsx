import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { TRANSLATE_LOCALES, type TranslateLocale } from "@shared/sprint83-translation";

const STORAGE_KEY = "sky444t-translate-lang";

function readTarget(): TranslateLocale {
  if (typeof window === "undefined") return "es";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return TRANSLATE_LOCALES.some((locale) => locale.code === stored) ? (stored as TranslateLocale) : "es";
}

export function InlineTranslateButton({
  text,
  surface,
  contentId,
}: {
  text: string;
  surface: string;
  contentId?: string | number;
}) {
  const [target, setTarget] = useState<TranslateLocale>(readTarget);
  const [translated, setTranslated] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const translate = trpc.translation.translateText.useMutation({
    onSuccess: (result) => {
      setTranslated(result.translated);
      setOpen(true);
    },
  });

  if (!text.trim()) return null;

  return (
    <div className="mt-1" data-testid={`translate-${surface}-${contentId ?? "x"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-hawking-target={`translate-${surface}-${contentId ?? "x"}`}
          className="font-mono text-[10px] uppercase tracking-wider text-cyan-300/80 underline-offset-2 hover:underline"
          onClick={() => {
            if (translated) {
              setOpen((value) => !value);
              return;
            }
            translate.mutate({ text, targetLanguage: target, sourceLanguage: "auto" });
          }}
          disabled={translate.isPending}
        >
          {translate.isPending ? "Translating…" : open && translated ? "Show original" : "Translate"}
        </button>
        <select
          aria-label="Translation language"
          className="rounded border border-white/10 bg-black/40 px-1 py-0.5 font-mono text-[10px] text-zinc-300"
          value={target}
          onChange={(event) => {
            const next = event.target.value as TranslateLocale;
            setTarget(next);
            window.localStorage.setItem(STORAGE_KEY, next);
            setTranslated(null);
            setOpen(false);
          }}
        >
          {TRANSLATE_LOCALES.map((locale) => (
            <option key={locale.code} value={locale.code}>{locale.nativeName}</option>
          ))}
        </select>
      </div>
      {open && translated && (
        <p className="mt-1 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2 py-1 text-xs leading-5 text-cyan-50" dir={target === "ar" ? "rtl" : "ltr"}>
          {translated}
        </p>
      )}
      {translate.error && <p className="mt-1 text-[10px] text-amber-200">Translation unavailable. Try another language.</p>}
    </div>
  );
}
