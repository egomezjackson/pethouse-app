"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Street-address input with suggestions from Photon (komoot's free OpenStreetMap geocoder, no API key).
 * Picking a suggestion fills the street, city, state and ZIP inputs (found by id) in the same form.
 * Fair use: we wait until typing pauses and only search with 4+ characters.
 */
type Feature = {
  properties: {
    housenumber?: string;
    street?: string;
    name?: string;
    city?: string;
    town?: string;
    village?: string;
    district?: string;
    county?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
    type?: string;
  };
};
type Suggestion = { street: string; city: string; state: string; zip: string; label: string };

const STATES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT",
  Delaware: "DE", "District of Columbia": "DC", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL",
  Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT",
  Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA",
  "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT",
  Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
};

function toSuggestion(f: Feature): Suggestion | null {
  const p = f.properties;
  if (p.countrycode && p.countrycode !== "US") return null;
  const streetName = p.street ?? (p.type === "street" ? p.name : undefined);
  if (!streetName) return null;
  const street = [p.housenumber, streetName].filter(Boolean).join(" ");
  const city = p.city ?? p.town ?? p.village ?? p.district ?? p.county ?? "";
  const state = p.state ? (STATES[p.state] ?? p.state) : "";
  const zip = p.postcode ?? "";
  return { street, city, state, zip, label: [street, city, [state, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ") };
}

function setField(form: HTMLFormElement | null, name: string, value: string) {
  const el = form?.elements.namedItem(name) as HTMLInputElement | null;
  if (el && value) el.value = value;
}

export function AddressAutocomplete({ defaultValue }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || value.trim().length < 4) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        // Our own server asks Photon (biased toward New York; the rest of the US still appears).
        const res = await fetch(`/api/address?q=${encodeURIComponent(value)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { features: Feature[] };
        const seen = new Set<string>();
        const list = (data.features ?? [])
          .map(toSuggestion)
          .filter((s): s is Suggestion => !!s && !seen.has(s.label) && !!seen.add(s.label))
          .slice(0, 6);
        setItems(list);
        setOpen(list.length > 0);
        setActive(-1);
      } catch {
        /* offline or service busy: the field still works as plain text */
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value]);

  function pick(s: Suggestion) {
    typed.current = false;
    setValue(s.street);
    const form = inputRef.current?.form ?? null;
    setField(form, "city", s.city);
    setField(form, "state", s.state);
    setField(form, "zip", s.zip);
    setOpen(false);
    (form?.elements.namedItem("unit") as HTMLInputElement | null)?.focus();
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        className="field"
        id="address"
        name="address"
        autoComplete="off"
        placeholder="Start typing: 123 W 87th St"
        value={value}
        onChange={(e) => {
          typed.current = true;
          setValue(e.target.value);
        }}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(items[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />
      {open && items.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-navy/10" role="listbox">
          {items.map((s, i) => (
            <li key={s.label} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                className={`block w-full px-4 py-2.5 text-left text-sm ${i === active ? "bg-sky" : "hover:bg-sky"}`}
              >
                📍 {s.label}
              </button>
            </li>
          ))}
          <li className="px-4 py-1 text-right text-[10px] text-navy/40">Suggestions © OpenStreetMap contributors</li>
        </ul>
      )}
    </div>
  );
}
