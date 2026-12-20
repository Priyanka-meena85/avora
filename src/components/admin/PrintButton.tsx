"use client";

import { btnCls } from "@/components/admin/ui";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${btnCls} print:hidden`}>
      Print / Save as PDF
    </button>
  );
}
