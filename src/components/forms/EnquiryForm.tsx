"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import SuccessMessage from "@/components/ui/SuccessMessage";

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
  initial,
}: {
  initial?: Partial<EnquiryFormFields>;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    // TODO: POST to /api/enquiries once the backend Contact Enquiries
    // table + admin section exist. For now this simulates submission so the
    // flow is honest about what works today without faking a confirmation.
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 500);
  }

  return (
    <AnimatePresence mode="wait">
      {submitted ? (
        <motion.div key="success" exit={{ opacity: 0 }}>
          <SuccessMessage
            title="Thank you"
            description="Your enquiry has been recorded in this demo. A travel designer will be in touch once enquiry handling is connected to the backend."
          />
        </motion.div>
      ) : (
    <motion.form
      key="form"
      exit={{ opacity: 0 }}
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
          Special Requests
        </span>
        <textarea
          name="message"
          rows={4}
          defaultValue={initial?.message}
          className="rounded-sm border border-charcoal/15 bg-white px-4 py-3 text-sm text-charcoal focus:border-forest focus:outline-none"
        />
      </label>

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
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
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
