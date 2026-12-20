import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { decryptSecret, otpauthUri } from "@/lib/totp";
import { disableTwoFactor, enableTwoFactor, newRecoveryCodes, startTwoFactor } from "./actions";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const staff = await requireStaffPage("dashboard", "view", { allowUnenrolled: true });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { totpEnabled: true, totpSecret: true, totpRecovery: true } });
  const pendingSecret = !user.totpEnabled && user.totpSecret ? decryptSecret(user.totpSecret) : null;
  const required = process.env.REQUIRE_ADMIN_2FA === "true";
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Security" description="Protect your admin account with a code from an authenticator app (Google Authenticator, Authy, 1Password…)." />
      {required && !user.totpEnabled && <p className="rounded-sm border border-gold/40 bg-gold/10 p-3 text-sm">Two-factor is required for staff accounts. Turn it on below to continue.</p>}
      {user.totpEnabled ? (
        <>
        <Card title="Recovery codes">
          <p className="mb-3 text-sm text-charcoal/70">If you lose your phone, a recovery code lets you sign in once. You have <strong>{user.totpRecovery.length}</strong> unused.</p>
          <ActionForm action={newRecoveryCodes} submitLabel="Generate new codes" confirm="This replaces any existing recovery codes. Continue?" className="flex flex-wrap items-end gap-3">
            <label className={labelCls}>Current code<input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className={inputCls} autoComplete="one-time-code" /></label>
          </ActionForm>
        </Card>
        <Card title="Two-factor is ON">
          <ActionForm action={disableTwoFactor} submitLabel="Turn off" confirm="Turn off two-factor authentication?" className="flex flex-wrap items-end gap-3">
            <label className={labelCls}>Current code<input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className={inputCls} autoComplete="one-time-code" /></label>
          </ActionForm>
        </Card>
        </>
      ) : pendingSecret ? (
        <Card title="Finish setup">
          <p className="text-sm">In your authenticator app choose “enter a setup key” and type:</p>
          <p className="my-2 break-all rounded-sm bg-ivory px-3 py-2 font-mono text-sm tracking-wider">{pendingSecret}</p>
          <p className="mb-3 break-all text-xs text-charcoal/50">Or open: {otpauthUri(staff.email, pendingSecret)}</p>
          <ActionForm action={enableTwoFactor} submitLabel="Turn on" className="flex flex-wrap items-end gap-3">
            <label className={labelCls}>6-digit code<input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className={inputCls} autoComplete="one-time-code" /></label>
          </ActionForm>
        </Card>
      ) : (
        <Card title="Two-factor is OFF">
          <ActionForm action={startTwoFactor} submitLabel="Set up two-factor"><span /></ActionForm>
        </Card>
      )}
    </div>
  );
}
