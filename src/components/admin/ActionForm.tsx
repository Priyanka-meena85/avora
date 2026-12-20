"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";

export default function ActionForm({
  action,
  children,
  submitLabel,
  className = "",
  buttonClassName = "rounded-sm bg-forest px-5 py-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-forest-light disabled:opacity-60",
  confirm,
  onSuccess,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submitLabel: string;
  className?: string;
  buttonClassName?: string;
  confirm?: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);
  useEffect(() => {
    if (state?.ok && state.redirectTo) router.push(state.redirectTo);
    if (state?.ok) onSuccess?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, router]);
  return (
    <form
      ref={formRef}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !confirmed.current) {
          e.preventDefault();
          dialogRef.current?.showModal();
        }
        confirmed.current = false;
      }}
    >
      {confirm && (
        <dialog ref={dialogRef} className="m-auto max-w-sm rounded-sm p-6 shadow-xl backdrop:bg-charcoal/50">
          <p className="text-sm text-charcoal">{confirm}</p>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => dialogRef.current?.close()} className="rounded-sm border border-charcoal/20 px-4 py-2 text-sm">Cancel</button>
            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close();
                confirmed.current = true;
                formRef.current?.requestSubmit();
              }}
              className="rounded-sm bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Confirm
            </button>
          </div>
        </dialog>
      )}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClassName}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-forest" : "text-red-600"}`}>
            {state.ok ? state.message : state.error}
          </p>
        )}
      </div>
    </form>
  );
}
