"use client";

import { useEffect, useState } from "react";

type ParishSettings = {
  name: string;
  logoUrl: string;
  heroImageUrl: string;
  slogan: string;
  diocese: string;
  deanery: string;
  email: string;
  phone: string;
  address: string;
  welcomeMessage: string;
  aboutTitle: string;
  description: string;
  history: string;
  mission: string;
  vision: string;
  patronSaint: string;
  feastDay: string;
  churchBankName: string;
  churchAccountNumber: string;
  churchAccountName: string;
  harvestBankName: string;
  harvestAccountNumber: string;
  harvestAccountName: string;
};

const emptySettings: ParishSettings = {
  name: "Mary Queen of Angels' Parish, Akure",
  logoUrl: "",
  heroImageUrl: "",
  slogan: "",
  diocese: "",
  deanery: "",
  email: "",
  phone: "",
  address: "",
  welcomeMessage: "",
  aboutTitle: "Our Parish",
  description: "",
  history: "",
  mission: "",
  vision: "",
  patronSaint: "",
  feastDay: "",
  churchBankName: "Polaris Bank",
  churchAccountNumber: "1770783871",
  churchAccountName: "Mary Queen of Angels church",
  harvestBankName: "Polaris Bank",
  harvestAccountNumber: "1770783912",
  harvestAccountName: "Mary Queen of Angels Harvest Account",
};

function normalizeSettings(value: Partial<ParishSettings> | null | undefined): ParishSettings {
  return {
    name: typeof value?.name === "string" ? value.name : emptySettings.name,
    logoUrl: typeof value?.logoUrl === "string" ? value.logoUrl : emptySettings.logoUrl,
    heroImageUrl: typeof value?.heroImageUrl === "string" ? value.heroImageUrl : emptySettings.heroImageUrl,
    slogan: typeof value?.slogan === "string" ? value.slogan : emptySettings.slogan,
    diocese: typeof value?.diocese === "string" ? value.diocese : emptySettings.diocese,
    deanery: typeof value?.deanery === "string" ? value.deanery : emptySettings.deanery,
    email: typeof value?.email === "string" ? value.email : emptySettings.email,
    phone: typeof value?.phone === "string" ? value.phone : emptySettings.phone,
    address: typeof value?.address === "string" ? value.address : emptySettings.address,
    welcomeMessage: typeof value?.welcomeMessage === "string" ? value.welcomeMessage : emptySettings.welcomeMessage,
    aboutTitle: typeof value?.aboutTitle === "string" ? value.aboutTitle : emptySettings.aboutTitle,
    description: typeof value?.description === "string" ? value.description : emptySettings.description,
    history: typeof value?.history === "string" ? value.history : emptySettings.history,
    mission: typeof value?.mission === "string" ? value.mission : emptySettings.mission,
    vision: typeof value?.vision === "string" ? value.vision : emptySettings.vision,
    patronSaint: typeof value?.patronSaint === "string" ? value.patronSaint : emptySettings.patronSaint,
    feastDay: typeof value?.feastDay === "string" ? value.feastDay : emptySettings.feastDay,
    churchBankName: typeof value?.churchBankName === "string" ? value.churchBankName : emptySettings.churchBankName,
    churchAccountNumber: typeof value?.churchAccountNumber === "string" ? value.churchAccountNumber : emptySettings.churchAccountNumber,
    churchAccountName: typeof value?.churchAccountName === "string" ? value.churchAccountName : emptySettings.churchAccountName,
    harvestBankName: typeof value?.harvestBankName === "string" ? value.harvestBankName : emptySettings.harvestBankName,
    harvestAccountNumber: typeof value?.harvestAccountNumber === "string" ? value.harvestAccountNumber : emptySettings.harvestAccountNumber,
    harvestAccountName: typeof value?.harvestAccountName === "string" ? value.harvestAccountName : emptySettings.harvestAccountName,
  };
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(emptySettings);
  const [status, setStatus] = useState("Loading settings...");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load settings");
        return result as ParishSettings;
      })
      .then((result) => {
        if (active) {
          setSettings(normalizeSettings(result));
          setStatus("");
        }
      })
      .catch((error: unknown) => {
        if (active) setStatus(error instanceof Error ? error.message : "Unable to load settings");
      });
    return () => {
      active = false;
    };
  }, []);

  function update(field: keyof ParishSettings, value: string) {
    setSettings((current) => ({ ...current, [field]: value }));
  }

  async function uploadImage(
    event: React.ChangeEvent<HTMLInputElement>,
    field: "logoUrl" | "heroImageUrl",
    endpoint: string,
    imageName: string,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setStatus(`${imageName} must be smaller than 5 MB.`);
      input.value = "";
      return;
    }

    setUploading(true);
    setStatus(`Uploading ${imageName.toLowerCase()}...`);
    try {
      const formData = new FormData();
      formData.set("file", file);
      const uploadResponse = await fetch(endpoint, { method: "POST", body: formData });
      const uploadResult: { url?: string; error?: string } = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploadResult.error || `${imageName} upload failed`);
      if (!uploadResult.url) throw new Error("Cloudinary returned no image URL");

      const updatedSettings = { ...settings, [field]: uploadResult.url };
      setSettings(updatedSettings);
      const saveResponse = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedSettings),
      });
      const saveResult = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(saveResult.error || `${imageName} uploaded but could not be saved to parish settings`);
      setSettings(normalizeSettings(saveResult.settings));
      setStatus(`${imageName} uploaded and saved.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : `${imageName} upload failed`);
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Saving settings...");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save settings");
      setSettings(normalizeSettings(result.settings));
      setStatus("Settings saved. Refresh the public site to see the changes.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to save settings");
    }
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a88a48]">Configuration</p>
      <h1 className="mt-2 text-3xl font-bold">Website Settings</h1>
      <form onSubmit={save} className="mt-8 grid max-w-4xl gap-6 rounded-lg border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">Church name<input required maxLength={160} value={settings.name} onChange={(event) => update("name", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Diocese<input value={settings.diocese} onChange={(event) => update("diocese", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Deanery<input maxLength={160} value={settings.deanery} onChange={(event) => update("deanery", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Parish slogan<input maxLength={200} value={settings.slogan} onChange={(event) => update("slogan", event.target.value)} placeholder="Mary Queen, Where we pray, We love, and We care" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <div className="sm:col-span-2">
            <label htmlFor="parish-logo" className="text-sm font-medium">Parish logo</label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {settings.logoUrl && <img src={settings.logoUrl} alt="Current parish logo" className="h-20 w-20 rounded-md border border-slate-200 object-contain p-2" />}
              <input id="parish-logo" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => uploadImage(event, "logoUrl", "/api/media/parish-logo", "Parish logo")} className="block w-full max-w-md text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#0b1f3a] file:px-4 file:py-2.5 file:font-semibold file:text-white disabled:opacity-50"/>
            </div>
            <p className="mt-2 text-xs text-slate-500">JPG, PNG, or WebP; maximum 5 MB. Uploading saves the logo and displays it in the public header.</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homepage-hero-image" className="text-sm font-medium">Homepage church image</label>
            <div className="mt-2 grid gap-4">
              {settings.heroImageUrl && <img src={settings.heroImageUrl} alt="Current homepage church image" className="h-40 w-full max-w-2xl rounded-md border border-slate-200 object-cover" />}
              <input id="homepage-hero-image" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => uploadImage(event, "heroImageUrl", "/api/media/homepage-hero", "Homepage church image")} className="block w-full max-w-md text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#0b1f3a] file:px-4 file:py-2.5 file:font-semibold file:text-white disabled:opacity-50"/>
            </div>
            <p className="mt-2 text-xs text-slate-500">This replaces the large background image at the top of the homepage. JPG, PNG, or WebP; maximum 5 MB.</p>
          </div>
          <label className="text-sm">Email<input type="email" value={settings.email} onChange={(event) => update("email", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Phone<input value={settings.phone} onChange={(event) => update("phone", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Address<textarea rows={3} value={settings.address} onChange={(event) => update("address", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Welcome message<textarea rows={4} value={settings.welcomeMessage} onChange={(event) => update("welcomeMessage", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <div className="border-t border-slate-200 pt-6 sm:col-span-2">
            <h2 className="text-xl font-bold">About Us page</h2>
            <p className="mt-1 text-sm text-slate-500">Edit the Our Parish page content below, then save settings to publish your changes.</p>
          </div>
          <label className="text-sm sm:col-span-2">About page heading<input maxLength={160} value={settings.aboutTitle} onChange={(event) => update("aboutTitle", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Parish introduction<textarea rows={4} maxLength={5000} value={settings.description} onChange={(event) => update("description", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Parish history<textarea rows={5} maxLength={10000} value={settings.history} onChange={(event) => update("history", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Mission<textarea rows={4} maxLength={5000} value={settings.mission} onChange={(event) => update("mission", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Vision<textarea rows={4} maxLength={5000} value={settings.vision} onChange={(event) => update("vision", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Patron saint<input maxLength={200} value={settings.patronSaint} onChange={(event) => update("patronSaint", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Parish feast day<input maxLength={200} value={settings.feastDay} onChange={(event) => update("feastDay", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <div className="border-t border-slate-200 pt-6 sm:col-span-2">
            <h2 className="text-xl font-bold">Public bank accounts</h2>
            <p className="mt-1 text-sm text-slate-500">These details will be visible in the public website footer.</p>
          </div>
          <label className="text-sm">Church account bank<input maxLength={100} value={settings.churchBankName} onChange={(event) => update("churchBankName", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Church account number<input maxLength={32} inputMode="numeric" value={settings.churchAccountNumber} onChange={(event) => update("churchAccountNumber", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Church account name<input maxLength={160} value={settings.churchAccountName} onChange={(event) => update("churchAccountName", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Harvest account bank<input maxLength={100} value={settings.harvestBankName} onChange={(event) => update("harvestBankName", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm">Harvest account number<input maxLength={32} inputMode="numeric" value={settings.harvestAccountNumber} onChange={(event) => update("harvestAccountNumber", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm sm:col-span-2">Harvest account name<input maxLength={160} value={settings.harvestAccountName} onChange={(event) => update("harvestAccountName", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5"/></label>
        </div>
        <button type="submit" disabled={uploading} className="justify-self-start rounded-md bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Save Settings</button>
        {status && <p role="status" className="text-sm text-slate-600">{status}</p>}
      </form>
    </div>
  );
}
