import ActionForm from "@/components/admin/ActionForm";
import ImageField from "@/components/admin/ImageField";
import { inputCls, labelCls } from "@/components/admin/ui";
import { savePackage } from "@/app/admin/packages/actions";
import type { Destination, TourPackage } from "@/types";

const CATEGORIES = ["domestic", "international", "luxury", "honeymoon", "family", "adventure", "group"];

export default function PackageForm({ pkg, hidden = false, destinations }: { pkg?: TourPackage; hidden?: boolean; destinations: Destination[] }) {
  return (
    <ActionForm action={savePackage} submitLabel={pkg ? "Save package" : "Create package"} className="grid gap-3 sm:grid-cols-2">
      {!pkg && <input type="hidden" name="isNew" value="1" />}
      <label className={labelCls}>Slug (URL){pkg ? <input name="slug" value={pkg.slug} readOnly className={`${inputCls} bg-ivory`} /> : <input name="slug" required placeholder="maldives-water-villa" className={inputCls} />}</label>
      <label className={labelCls}>Title<input name="title" required defaultValue={pkg?.title} className={inputCls} /></label>
      <label className={labelCls}>Destination<select name="destinationSlug" defaultValue={pkg?.destinationSlug} required className={inputCls}>{destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></label>
      <label className={labelCls}>Category<select name="category" defaultValue={pkg?.category} className={inputCls}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      <div className={`${labelCls} sm:col-span-2`}>Image<ImageField name="image" defaultValue={pkg?.image} /></div>
      <label className={labelCls}>Days<input name="durationDays" type="number" min={1} required defaultValue={pkg?.durationDays} className={inputCls} /></label>
      <label className={labelCls}>Nights<input name="durationNights" type="number" min={0} required defaultValue={pkg?.durationNights} className={inputCls} /></label>
      <label className={labelCls}>Price from (₹ per person)<input name="priceFromInr" type="number" min={1000} required defaultValue={pkg?.priceFromInr} className={inputCls} /></label>
      <div className="flex items-end gap-5 pb-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={pkg?.featured} /> Featured</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="bestseller" defaultChecked={pkg?.bestseller} /> Bestseller</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="hidden" defaultChecked={hidden} /> Hidden from site</label>
      </div>
      <label className={`${labelCls} sm:col-span-2`}>Highlights (one per line)<textarea name="highlights" required rows={5} defaultValue={pkg?.highlights.join("\n")} className={inputCls} /></label>
      <label className={`${labelCls} sm:col-span-2`}>Overview (optional)<textarea name="overview" rows={3} defaultValue={pkg?.overview} className={inputCls} /></label>
      <label className={`${labelCls} sm:col-span-2`}>Day-by-day itinerary (one day per line: Title | Description)<textarea name="itinerary" rows={6} placeholder={"Arrival in Ubud | Private transfer to your villa and a welcome dinner."} defaultValue={pkg?.itinerary?.map((i) => `${i.title} | ${i.description}`).join("\n")} className={inputCls} /></label>
      <label className={labelCls}>Inclusions (one per line)<textarea name="inclusions" rows={5} defaultValue={pkg?.inclusions?.join("\n")} className={inputCls} /></label>
      <label className={labelCls}>Exclusions (one per line)<textarea name="exclusions" rows={5} defaultValue={pkg?.exclusions?.join("\n")} className={inputCls} /></label>
      <label className={`${labelCls} sm:col-span-2`}>Gallery image URLs (one per line; upload images in Journal posts or paste /api/media/… links)<textarea name="gallery" rows={3} defaultValue={pkg?.gallery?.join("\n")} className={inputCls} /></label>
    </ActionForm>
  );
}
