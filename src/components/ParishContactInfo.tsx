"use client";

import { useEffect, useState } from "react";

type ContactDetails = {
  email: string;
  phone: string;
  address: string;
};

const parishAddress = "Oba Osupa (Hospital) Road, Akure, Ondo State.";
const unpunctuatedAddress = /^Oba Osupa \(Hospital\) Road,?\s+Akure,?\s+Ondo State\.?$/i;

export default function ParishContactInfo({ variant = "page" }: { variant?: "page" | "footer" }) {
  const [details, setDetails] = useState<ContactDetails | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load parish contact details");
        return response.json() as Promise<Partial<ContactDetails>>;
      })
      .then((settings) => {
        if (active) {
          setDetails({
            email: settings.email ?? "",
            phone: settings.phone ?? "",
            address: settings.address ?? "",
          });
        }
      })
      .catch((error: unknown) => console.warn(error))
      .finally(() => {
        active = false;
      });
    return () => {
      active = false;
    };
  }, []);

  const savedAddress = details?.address.trim();
  const address = !savedAddress || unpunctuatedAddress.test(savedAddress) ? parishAddress : savedAddress;
  const textColor = variant === "footer" ? "text-white/75" : "text-slate-600";
  const labelColor = variant === "footer" ? "text-white" : "text-slate-800";

  return (
    <div className={`grid gap-3 text-sm leading-6 ${textColor}`}>
      <p><span className={`font-semibold ${labelColor}`}>Address:</span> {address}</p>
      {details?.phone && <p><span className={`font-semibold ${labelColor}`}>Phone:</span> <a className="hover:underline" href={`tel:${details.phone}`}>{details.phone}</a></p>}
      {details?.email && <p><span className={`font-semibold ${labelColor}`}>Email:</span> <a className="hover:underline" href={`mailto:${details.email}`}>{details.email}</a></p>}
    </div>
  );
}
