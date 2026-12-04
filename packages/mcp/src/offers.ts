import type { PinnedRecord, ToolOffers } from "@amax/core";
import type { RegisteredTool } from "./registry";

const inApp = (href: string) => /^\/(?![/\\])[^\s\x00-\x1f\x7f]*$/.test(href);

/**
 * 159: what one read call offers in chat. A tool's own `offers` wins; otherwise a record pin spec offers that record's
 * pin, by its id. A file whose href isn't an in-app path is dropped, so a result can never offer a link off amax.
 */
export function offersOf(t: Pick<RegisteredTool, "name" | "scope" | "pin" | "offers">, result: unknown, input: Record<string, unknown>): Required<ToolOffers> {
  if (t.scope !== "read") return { files: [], pins: [] };
  if (t.offers) {
    const o = (t.offers as (r: unknown, i: unknown) => ToolOffers)(result, input);
    return { files: (o.files ?? []).filter((f) => inApp(f.href)), pins: o.pins ?? [] };
  }
  if (!t.pin || t.pin === "view") return { files: [], pins: [] };
  const rec = (t.pin.of as (r: unknown) => PinnedRecord | null)(result);
  return { files: [], pins: rec ? [{ label: rec.label, tool: t.name, args: { [t.pin.id]: rec.id } }] : [] };
}
