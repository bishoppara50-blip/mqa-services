"use client";

import { useEffect, useState } from "react";
import { stripWelcomeMessageLabel } from "@/lib/welcome-message";

const fallback = "Our parish is committed to forming disciples, celebrating the sacraments and reaching out to every member of our community.";

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export default function ParishWelcomeMessage() {
  const [message, setMessage] = useState(fallback);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        const settings = await response.json();
        if (!response.ok) throw new Error(settings.error || "Unable to load parish welcome message");
        return settings as { welcomeMessage?: string };
      })
      .then((settings) => {
        if (active && settings.welcomeMessage?.trim()) setMessage(settings.welcomeMessage);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load parish welcome message");
      });
    return () => {
      active = false;
    };
  }, []);

  const welcomeText = stripWelcomeMessageLabel(message);
  const paragraphs = welcomeText.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const visibleParagraphs = expanded ? paragraphs : paragraphs.slice(0, 4);

  return (
    <div className="mt-6 space-y-4 leading-8 text-slate-600">
      {visibleParagraphs.map((paragraph, index) => (
        <p key={index}>
          {paragraph.split("\n").map((line, lineIndex) => (
            <span key={lineIndex}>
              {renderInline(line)}
              {lineIndex < paragraph.split("\n").length - 1 && <br />}
            </span>
          ))}
        </p>
      ))}
      {paragraphs.length > 4 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="text-sm font-bold text-[#0b1f3a] underline decoration-[#b09150] underline-offset-4"
        >
          {expanded ? "Show less" : "Read the full welcome"}
        </button>
      )}
      {error && <p role="status" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
