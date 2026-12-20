"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import SuccessMessage from "@/components/ui/SuccessMessage";
import AntiSpamFields, { spamFields } from "@/components/forms/AntiSpamFields";
import { trackEvent } from "@/lib/analytics";

export interface EnquiryFormFields {
  name: string;
  email: string;
  phone: string;
  destination: string;
  travelDates: string;
  travellers: string;
  budget: string;
  message: string;
}

export default function EnquiryForm({
  source,
  packageSlug,
  initial,
}: {
  source: "contact" | "custom_trip_planner";
  packageSlug?: string;
  initial?: Partial<EnquiryFormFields>;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const data = new FormData(e.currentTarget);
    const payload = {
      source,
      packageSlug,
      name: data.get("name") as string,
      email: data.get("email") as string,
      phone: (data.get("phone") as string) || undefined,
      destination: (data.get("destination") as string) || undefined,
      travelDates: (data.get("travelDates") as string) || undefined,
      travellers: (data.get("travellers") as string) || undefined,
      budget: (data.get("budget") as string) || undefined,
      message: (data.get("message") as string) || undefined,
      ...spamFields(e.currentTarget),
    };

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      trackEvent("generate_lead", { source });
      setSubmitted(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence mode="wait">
      {submitted ? (
        <motion.div key="success" exit={{ opacity: 0 }}>
          <SuccessMessage
            title="Thank you"
            description="Your enquiry has been received. A travel designer will be in touch shortly."
          />
        </motion.div>
      ) : (
    <motion.form
      key="form"
      exit={{ opacity: 0 }}
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AntiSpamFields />
      <TextField label="Full Name" name="name" required defaultValue={initial?.name} />
      <TextField label="Email" name="email" type="email" required defaultValue={initial?.email} />
      <TextField label="Phone" name="phone" type="tel" defaultValue={initial?.phone} />
      <TextField
        label="Preferred Destination"
        name="destination"
        defaultValue={initial?.destination}
      />
      <TextField label="Travel Dates" name="travelDates" defaultValue={initial?.travelDates} />
      <TextField label="Number of Travellers" name="travellers" defaultValue={initial?.travellers} />
      <TextField
        label="Budget (INR)"
        name="budget"
        defaultValue={initial?.budget}
        className="sm:col-span-2"
      />
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
          Special Requests
        </span>
        <textarea
          name="message"
          rows={4}
          defaultValue={initial?.message}
          className="rounded-sm border border-charcoal/15 bg-white px-4 py-3 text-sm text-charcoal focus:border-forest focus:outline-none"
        />
      </label>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 text-sm text-red-600 sm:col-span-2"
          >
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="sm:col-span-2">
        <Button type="submit" className="w-full sm:w-auto" loading={submitting} showArrow>
          Submit Enquiry
        </Button>
      </div>
    </motion.form>
      )}
    </AnimatePresence>
  );
}

function TextField({
  label,
  name,
  type = "text",
  required,
  defaultValue,
  className = "",
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
        {label}
        {required && " *"}
      </span>
      <input
        type={type}
        name={name}
        required={required}
        defaultValue={defaultValue}
        className="rounded-sm border border-charcoal/15 bg-white px-4 py-3 text-sm text-charcoal focus:border-forest focus:outline-none"
      />
    </label>
  );
}
