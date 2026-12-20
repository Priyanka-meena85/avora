export type Role = "customer" | "super_admin" | "sales" | "accountant" | "tour_manager";
export type Level = "none" | "view" | "manage";
export type AdminModule =
  | "dashboard"
  | "leads"
  | "customers"
  | "quotations"
  | "bookings"
  | "payments"
  | "expenses"
  | "vendors"
  | "trips"
  | "tasks"
  | "reports"
  | "departures"
  | "team"
  | "audit";

export const STAFF_ROLES: Role[] = ["super_admin", "sales", "accountant", "tour_manager"];

export const ROLE_LABELS: Record<Role, string> = {
  customer: "Customer",
  super_admin: "Super Admin",
  sales: "Sales",
  accountant: "Accountant",
  tour_manager: "Tour Manager",
};

// Deny by default: anything not listed is "none".
const MATRIX: Record<Exclude<Role, "customer">, Partial<Record<AdminModule, Level>>> = {
  super_admin: {
    dashboard: "manage", leads: "manage", customers: "manage", quotations: "manage", bookings: "manage",
    payments: "manage", expenses: "manage", vendors: "manage", trips: "manage", tasks: "manage",
    reports: "manage", departures: "manage", team: "manage", audit: "view",
  },
  sales: {
    dashboard: "view", leads: "manage", customers: "manage", quotations: "manage", bookings: "manage",
    payments: "view", trips: "view", tasks: "manage", reports: "view", departures: "view",
  },
  accountant: {
    dashboard: "view", leads: "view", customers: "view", quotations: "view", bookings: "view",
    payments: "manage", expenses: "manage", vendors: "manage", tasks: "manage", reports: "view",
  },
  tour_manager: {
    dashboard: "view", leads: "view", customers: "view", quotations: "view", bookings: "view",
    payments: "view", vendors: "view", trips: "manage", tasks: "manage", reports: "view", departures: "manage",
  },
};

const RANK: Record<Level, number> = { none: 0, view: 1, manage: 2 };

export function levelFor(role: string | null | undefined, module: AdminModule): Level {
  if (!role || !Object.hasOwn(MATRIX, role)) return "none";
  return MATRIX[role as keyof typeof MATRIX][module] ?? "none";
}

export function can(role: string | null | undefined, module: AdminModule, need: Level = "view"): boolean {
  return need !== "none" && RANK[levelFor(role, module)] >= RANK[need];
}

export function isStaff(role: string | null | undefined): boolean {
  return !!role && Object.hasOwn(MATRIX, role);
}
