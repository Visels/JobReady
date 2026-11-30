"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  ClipboardList,
  ChevronRight,
  CreditCard,
  FileText,
  Gift,
  Home,
  LifeBuoy,
  LockKeyhole,
  LogOut,
  Mic,
  PlusCircle,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { DashboardNotificationsPopover } from "@/components/dashboard/NotificationsPopover";
import { BrandMark } from "@/components/ui/BrandMark";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { PurchaseButton } from "@/components/ui/PurchaseButton";
import { publicProductConfig } from "@/config/public";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { SidebarPlan, SidebarUser } from "@/types/dashboard";

const SIDEBAR_STORAGE_KEY = "jobready.workspace.sidebar-collapsed.v1";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  match: (pathname: string) => boolean;
};

type AccountItem = {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
};

const workspaceItems: NavItem[] = [
  {
    label: "Home",
    icon: Home,
    href: "/dashboard",
    match: (pathname) => pathname === "/dashboard",
  },
  {
    label: "Find Jobs",
    icon: BriefcaseBusiness,
    href: "/find-jobs",
    match: (pathname) =>
      pathname.startsWith("/find-jobs") || pathname.startsWith("/jobs"),
  },
  {
    label: "Saved Jobs",
    icon: Bookmark,
    href: "/saved-jobs",
    match: (pathname) => pathname.startsWith("/saved-jobs"),
  },
  {
    label: "Applications",
    icon: ClipboardList,
    href: "/applications",
    match: (pathname) => pathname.startsWith("/applications"),
  },
];

const prepareItems: NavItem[] = [
  {
    label: "Mock Interview",
    icon: Mic,
    href: "/interviews/new",
    match: (pathname) => pathname.startsWith("/interviews"),
  },
  {
    label: "CV & Resume",
    icon: FileText,
    href: "/cv-resume",
    match: (pathname) => pathname.startsWith("/cv-resume"),
  },
  {
    label: "Reports & Progress",
    icon: BarChart3,
    href: "/reports",
    match: (pathname) => pathname.startsWith("/reports"),
  },
  {
    label: "Career Resources",
    icon: BookOpen,
    href: "/career-resources",
    match: (pathname) => pathname.startsWith("/career-resources"),
  },
];

const mobileItems: NavItem[] = [
  workspaceItems[0],
  {
    ...workspaceItems[1],
    label: "Jobs",
  },
  {
    ...prepareItems[0],
    label: "Interviews",
  },
  {
    ...prepareItems[1],
    label: "CV",
  },
  workspaceItems[3],
];

const accountItems: AccountItem[] = [
  {
    label: "Credits & Billing",
    href: "/billing",
    description: "View access, free credits, and purchase options.",
    icon: CreditCard,
  },
  {
    label: "Help",
    href: "/help",
    description: "Get support for jobs, CV/resume prep, or interviews.",
    icon: LifeBuoy,
  },
  {
    label: "Profile & Preferences",
    href: "/profile",
    description: "Keep optional role and location preferences lightweight.",
    icon: UserRound,
  },
  {
    label: "Referrals",
    href: "/refer-friends",
    description: "Invite friends without crowding your primary workspace.",
    icon: Gift,
  },
  {
    label: "Privacy & Data",
    href: "/privacy-data",
    description: "Review private data controls and public policy links.",
    icon: LockKeyhole,
  },
];

const adminItem: NavItem = {
  label: "Admin",
  icon: ShieldCheck,
  href: "/admin",
  match: (pathname) => pathname.startsWith("/admin"),
};

const pageContexts = [
  {
    match: (pathname: string) => pathname === "/dashboard",
    title: "Workspace",
    kicker: "Jiandae",
    action: { href: "/interviews/new", label: "New mock interview" },
  },
  {
    match: (pathname: string) =>
      pathname.startsWith("/find-jobs") || pathname.startsWith("/jobs"),
    title: "Find Jobs",
    kicker: "Verified opportunities",
    action: { href: "/saved-jobs", label: "Saved jobs" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/saved-jobs"),
    title: "Saved Jobs",
    kicker: "Private shortlist",
    action: { href: "/find-jobs", label: "Find more jobs" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/applications"),
    title: "Applications",
    kicker: "Private pipeline",
    action: { href: "/saved-jobs", label: "Use saved job" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/interviews"),
    title: "Mock Interviews",
    kicker: "Text and voice practice",
    action: { href: "/interviews/new", label: "Set up practice" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/cv-resume"),
    title: "CV & Resume",
    kicker: "Base and tailored versions",
    action: { href: "/find-jobs", label: "Choose a target" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/reports"),
    title: "Reports & Progress",
    kicker: "Evidence-backed coaching",
    action: { href: "/interviews/new", label: "Practise again" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/career-resources"),
    title: "Career Resources",
    kicker: "Kenya and Africa job search support",
    action: { href: "/find-jobs", label: "Browse jobs" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/billing"),
    title: "Credits & Billing",
    kicker: "Account access",
    action: { href: "/dashboard", label: "Back to workspace" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/admin"),
    title: "Admin",
    kicker: "Content operations",
    action: { href: "/admin", label: "Admin home" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/help"),
    title: "Help",
    kicker: "Support",
    action: { href: `mailto:${publicProductConfig.legal.supportEmail}`, label: "Email support" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/profile"),
    title: "Profile & Preferences",
    kicker: "Optional setup",
    action: { href: "/dashboard", label: "Skip for now" },
  },
  {
    match: (pathname: string) => pathname.startsWith("/privacy-data"),
    title: "Privacy & Data",
    kicker: "Private controls",
    action: { href: "/privacy", label: "Public policy" },
  },
] satisfies Array<{
  match: (pathname: string) => boolean;
  title: string;
  kicker: string;
  action: { href: string; label: string };
}>;

function isInterviewRoom(pathname: string) {
  return (
    /^\/session\/[^/]+$/.test(pathname) ||
    /^\/interviews\/[^/]+\/(room|voice)$/.test(pathname)
  );
}

function classes(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function accountName(user: SidebarUser) {
  return user.name?.trim() || user.email?.split("@")[0]?.trim() || "Candidate";
}

function accountInitial(user: SidebarUser) {
  return accountName(user).charAt(0).toUpperCase() || "C";
}

function planSummary(plan: SidebarPlan) {
  if (plan.hasUnlimitedCredits) return "Unlimited credits";
  if (plan.creditBalance > 0) {
    return `${plan.creditBalance} credit${plan.creditBalance === 1 ? "" : "s"}`;
  }

  if (plan.daysRemaining > 0) {
    return `${plan.daysRemaining} days active`;
  }

  return "No credits available";
}

function NavLink({
  item,
  collapsed,
  pathname,
}: {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
}) {
  const active = item.match(pathname);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={classes(
        "group flex min-h-10 items-center rounded-lg border text-[12px] font-semibold transition duration-200 ease-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none",
        collapsed ? "justify-center px-2" : "gap-2.5 px-2.5",
        active
          ? "border-white/18 bg-white text-primary shadow-[0_16px_34px_rgba(0,0,0,0.12)]"
          : "border-transparent text-white/78 hover:bg-white/10 hover:text-white",
      )}
    >
      <span
        aria-hidden="true"
        className={classes(
          "grid h-7 w-7 flex-none place-items-center rounded-md border",
          active
            ? "border-primary/10 bg-primary text-white"
            : "border-white/12 bg-white/8 text-white/72 group-hover:border-white/22 group-hover:text-white",
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
      {collapsed ? <span className="sr-only">{item.label}</span> : null}
    </Link>
  );
}

function DesktopSidebar({
  collapsed,
  onToggle,
  pathname,
  user,
  plan,
  canManageContent,
  onOpenAccount,
}: {
  collapsed: boolean;
  onToggle: () => void;
  pathname: string;
  user: SidebarUser;
  plan: SidebarPlan;
  canManageContent: boolean;
  onOpenAccount: () => void;
}) {
  const brandName = publicProductConfig.brand.name;

  return (
    <aside
      className={classes(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/8 bg-primary px-3 py-4 text-white transition-[width] duration-300 ease-soft motion-reduce:transition-none lg:flex",
        collapsed ? "w-[72px]" : "w-[276px]",
      )}
      aria-label="Primary workspace navigation"
    >
      <div
        className={classes(
          "flex min-h-10 items-center",
          collapsed ? "justify-center" : "justify-between gap-3 px-1",
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Expand side panel"
            aria-pressed={collapsed}
            title="Expand side panel"
            className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 transition duration-200 ease-soft hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none"
          >
            <BrandMark mode="compact" tone="reversed" markClassName="h-6 w-6" />
          </button>
        ) : (
          <>
            <Link
              href="/dashboard"
              aria-label={`${brandName} workspace home`}
              title={brandName}
              className="min-w-0 rounded-xl px-1 py-1 transition duration-300 ease-soft hover:bg-white/8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
            >
              <BrandMark
                mode="full"
                tone="reversed"
                className="inline-flex min-w-0 items-center"
                wordmarkClassName="h-7"
              />
            </Link>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse side panel"
              aria-pressed={collapsed}
              title="Collapse side panel"
              className="grid h-8 w-8 flex-none place-items-center rounded-lg border border-white/12 text-[10px] font-bold text-white/70 transition duration-200 ease-soft hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none"
            >
              <span aria-hidden="true">{"<<"}</span>
            </button>
          </>
        )}
      </div>

      <nav className="mt-6 flex-1 space-y-5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="space-y-1">
          {workspaceItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              collapsed={collapsed}
              pathname={pathname}
            />
          ))}
        </div>

        <section>
          {!collapsed ? (
            <h2 className="px-2 text-[9px] font-medium text-white/48">
              Prepare
            </h2>
          ) : (
            <span className="sr-only">Prepare</span>
          )}
          <div className="mt-1.5 space-y-1">
            {prepareItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                collapsed={collapsed}
                pathname={pathname}
              />
            ))}
          </div>
        </section>

        {canManageContent ? (
          <section>
            {!collapsed ? (
              <h2 className="px-2 text-[9px] font-medium text-white/48">
                Operations
              </h2>
            ) : (
              <span className="sr-only">Operations</span>
            )}
            <div className="mt-1.5 space-y-1">
              <NavLink
                item={adminItem}
                collapsed={collapsed}
                pathname={pathname}
              />
            </div>
          </section>
        ) : null}
      </nav>

      <div className="space-y-3">
        {!collapsed ? (
          <div className="rounded-xl border border-white/10 bg-white/7 p-2.5">
            <p className="text-[9px] font-medium text-white/48">
              Account
            </p>
            <p className="mt-1.5 text-[11px] font-semibold leading-4 text-white">
              {planSummary(plan)}
            </p>
            <p className="mt-0.5 text-[9px] leading-4 text-white/58">
              {plan.name}
            </p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onOpenAccount}
          aria-label="Open account menu"
          aria-haspopup="dialog"
          title={collapsed ? accountName(user) : undefined}
          className={classes(
            "flex min-h-10 w-full items-center rounded-xl border border-white/10 bg-white/7 text-left text-white transition duration-200 ease-soft hover:bg-white/12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none",
            collapsed ? "justify-center px-1" : "gap-3 px-2",
          )}
        >
          <span className="grid h-8 w-8 flex-none place-items-center overflow-hidden rounded-lg bg-white/14 text-[11px] font-semibold ring-1 ring-white/12">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              accountInitial(user)
            )}
          </span>
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-semibold">
                {accountName(user)}
              </span>
              <span className="mt-0.5 block truncate text-[9px] text-white/58">
                {user.email ?? "No email available"}
              </span>
            </span>
          ) : null}
        </button>
      </div>
    </aside>
  );
}

function MobileBottomNav({
  pathname,
}: {
  pathname: string;
}) {
  return (
    <nav
      aria-label="Mobile primary navigation"
      className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 overflow-hidden rounded-xl border border-muted-line bg-surface/96 p-1 shadow-[0_14px_40px_rgba(27,36,48,0.14)] backdrop-blur lg:hidden"
    >
      {mobileItems.map((item) => {
        const active = item.match(pathname);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            title={item.label}
            className={classes(
              "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-center text-[10px] font-semibold transition duration-200 ease-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none",
              active
                ? "bg-primary text-white"
                : "text-muted hover:bg-surface-soft hover:text-primary",
            )}
          >
            <span
              aria-hidden="true"
              className={classes(
                "grid h-6 w-6 place-items-center rounded-md border",
                active
                  ? "border-white/18 bg-white/12 text-white"
                  : "border-muted-line bg-surface text-muted",
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function AccountMenuPanel({
  user,
  plan,
  onClose,
  onSignOut,
}: {
  user: SidebarUser;
  plan: SidebarPlan;
  onClose: () => void;
  onSignOut: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-menu-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-primary/35 pt-6 backdrop-blur-[3px] lg:items-center lg:px-5 lg:py-6"
    >
      <div className="max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto overscroll-contain rounded-t-[24px] bg-surface text-foreground shadow-shell sm:max-w-[520px] lg:rounded-[24px]">
        <header className="bg-primary px-5 pb-5 pt-5 text-white sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[10px] font-semibold uppercase tracking-badge text-white/65">
              Account
            </p>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="grid h-9 w-9 flex-none place-items-center rounded-lg border border-white/20 bg-white/10 text-white transition duration-200 ease-soft hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none"
              aria-label="Close account menu"
            >
              <X className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex min-w-0 items-center gap-3">
            <span className="grid h-12 w-12 flex-none place-items-center overflow-hidden rounded-xl border border-white/20 bg-white/15 text-[18px] font-semibold text-white">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.image} alt="" className="h-full w-full object-cover" />
              ) : (
                accountInitial(user)
              )}
            </span>
            <div className="min-w-0">
              <h2 id="account-menu-title" className="truncate text-[22px] font-semibold leading-tight tracking-[-0.035em]">
                {accountName(user)}
              </h2>
              <p className="mt-0.5 truncate text-[12px] text-white/70">
                {user.email ?? "No email available"}
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3">
            <span className="mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-lg bg-accent text-accent-foreground">
              <CreditCard className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-5">{planSummary(plan)}</p>
              <p className="mt-0.5 text-[11px] leading-[1.45] text-white/70">
                {plan.name}. Saved jobs, applications, reports, and CV/resume
                files remain private to this account.
              </p>
            </div>
          </div>
        </header>

        <nav aria-label="Account settings" className="divide-y divide-muted-line px-4 py-2 sm:px-5">
          {accountItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className="group flex min-h-[62px] items-center gap-3 rounded-lg px-2 py-2.5 transition duration-200 ease-soft hover:bg-surface-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
            >
              <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-primary-soft text-primary transition-colors duration-200 group-hover:bg-primary-tint">
                <item.icon className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-5 text-foreground">{item.label}</span>
                <span className="block text-[11px] leading-4 text-muted">{item.description}</span>
              </span>
              <ChevronRight className="h-4 w-4 flex-none text-muted-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        {plan.creditBalance === 0 && !plan.hasUnlimitedCredits ? (
          <section aria-label="Add credits" className="mx-4 mb-3 rounded-xl border border-muted-line bg-surface-warm p-3 sm:mx-5">
            <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-foreground">
              <PlusCircle className="h-4 w-4 text-primary" strokeWidth={1.8} aria-hidden="true" />
              Add credits
            </div>
            <div className="grid grid-cols-2 gap-2">
              <PurchaseButton
                label="Buy 30 credits"
                plan="interview-standard"
                variant="accountMenu"
              />
              <PurchaseButton
                label="Buy 150 credits"
                plan="job-readiness-bundle"
                variant="accountMenu"
              />
            </div>
          </section>
        ) : null}

        <div className="border-t border-muted-line bg-surface-soft px-4 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-[12px] font-semibold text-danger transition duration-200 ease-soft hover:bg-danger-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

function SignOutDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-out-title"
      className="fixed inset-0 z-[60] grid place-items-center bg-primary/18 px-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-[1.5rem] border border-muted-line bg-surface p-5 text-center shadow-shell">
        <p className="text-[10px] font-black uppercase tracking-badge text-muted-subtle">
          Account
        </p>
        <h2
          id="sign-out-title"
          className="mt-2 text-[21px] font-black tracking-[-0.04em] text-foreground"
        >
          Sign out of {publicProductConfig.brand.name}?
        </h2>
        <p className="mt-2 text-[12px] leading-5 text-muted">
          Your private jobs, applications, documents, and interview reports stay
          in your account.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-10 rounded-xl border border-muted-line bg-surface px-3 text-[12px] font-black text-foreground transition duration-300 ease-soft hover:bg-surface-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
          >
            Stay signed in
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-10 rounded-xl bg-primary px-3 text-[12px] font-black text-white transition duration-300 ease-soft hover:bg-primary/92 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkspaceTopBar({
  pathname,
  user,
  plan,
  onOpenAccount,
}: {
  pathname: string;
  user: SidebarUser;
  plan: SidebarPlan;
  onOpenAccount: () => void;
}) {
  const context =
    pageContexts.find((item) => item.match(pathname)) ?? pageContexts[0];
  const notifications = useMemo(() => {
    const items = [];

    if ((plan.unreadNotificationCount ?? 0) > 0 && (plan.savedJobCount ?? 0) > 0) {
      items.push({
        id: "saved-jobs",
        title: "Saved jobs need review",
        body: "Check closing dates or job changes before deciding your next application step.",
        time: "Now",
      });
    }
    if ((plan.openApplicationCount ?? 0) > 0) {
      items.push({
        id: "applications",
        title: "Application tracker active",
        body: `${plan.openApplicationCount} private application${
          plan.openApplicationCount === 1 ? "" : "s"
        } can be resumed from the workspace.`,
        time: "Today",
      });
    }
    if (
      plan.creditBalance === 0 && !plan.hasUnlimitedCredits
    ) {
      items.push({
        id: "credits",
        title: "Credits running low",
        body: "You can still browse jobs and manage applications. Buy credits when you need more preparation.",
        time: "Account",
      });
    }

    return items;
  }, [plan]);

  return (
    <header className="sticky top-0 z-20 border-b border-muted-line bg-background/94 px-4 py-2 backdrop-blur md:px-6 lg:px-8">
      <div className={classes("flex min-h-12 items-center gap-4", pathname === "/cv-resume" ? "justify-end" : "justify-between")}>
        {pathname !== "/cv-resume" ? (
          <div className="min-w-0">
            <p className="text-[9px] font-medium text-muted-subtle">
              {context.kicker}
            </p>
            <h1 className="mt-0.5 truncate text-[16px] font-semibold tracking-[-0.025em] text-foreground md:text-[17px]">
              {context.title}
            </h1>
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Link
            href={context.action.href}
            className={classes(
              "hidden min-h-9 items-center justify-center gap-2 rounded-lg border px-3.5 text-[11px] font-semibold transition duration-200 ease-soft hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none sm:inline-flex",
              pathname === "/dashboard"
                ? "border-accent bg-accent text-accent-foreground shadow-[0_8px_20px_rgba(216,161,46,0.2)] hover:bg-accent/90"
                : "border-muted-line bg-surface text-foreground hover:border-muted-line-strong hover:bg-surface-soft",
            )}
          >
            {pathname === "/dashboard" ? (
              <Mic className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            ) : pathname.startsWith("/billing") ? (
              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            ) : null}
            {context.action.label}
          </Link>
          <DashboardNotificationsPopover notifications={notifications} />
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Open account and more menu"
            aria-haspopup="dialog"
            title="Account and more"
            className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg border border-muted-line bg-surface text-[11px] font-semibold text-primary transition duration-200 ease-soft hover:border-muted-line-strong hover:bg-surface-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
          >
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              accountInitial(user)
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function FocusRail() {
  const [helpOpen, setHelpOpen] = useState(false);
  const portalTarget =
    typeof document === "undefined" ? null : document.body;

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 flex w-12 flex-col items-center justify-between bg-primary px-2 py-5 text-white shadow-[8px_0_30px_color-mix(in_srgb,var(--color-primary)_16%,transparent)]">
        <Link
          href="/dashboard"
          aria-label="Return to Jiandae home"
          title="Return to Jiandae home"
          className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-[9px] font-black tracking-[-0.02em] transition duration-300 ease-soft hover:bg-white/16 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none"
        >
          JR
        </Link>
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-full border border-white/18 bg-white/8 text-[10px] font-black text-white/78 transition duration-300 ease-soft hover:border-white/34 hover:bg-white/12 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-press motion-reduce:transition-none"
          aria-label="Interview guidelines"
          title="Interview guidelines"
        >
          ?
        </button>
      </aside>

      {helpOpen && portalTarget
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="interview-help-title"
              className="fixed inset-0 z-50 grid place-items-center bg-primary/16 px-5 backdrop-blur-sm"
            >
              <div className="w-full max-w-md rounded-panel-2xl border border-muted-line bg-surface p-5 shadow-shell">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-eyebrow font-bold uppercase tracking-badge text-muted">
                      Focus mode
                    </p>
                    <h2
                      id="interview-help-title"
                      className="mt-2 text-xl font-semibold text-foreground"
                    >
                      Interview guidelines
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    className="grid h-9 w-9 flex-none place-items-center rounded-full border border-muted-line bg-surface text-[12px] font-black transition duration-300 ease-soft hover:border-muted-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
                    aria-label="Close guidelines"
                  >
                    X
                  </button>
                </div>
                <div className="mt-5 rounded-panel-lg border border-warning/35 bg-warning-surface px-4 py-3 text-sm font-normal leading-6 text-warning">
                  <ul className="space-y-2">
                    <li>Answer directly first, then add one specific example.</li>
                    <li>Use role, company, and job facts only when they are true.</li>
                    <li>Pause before moving from the situation to your action and result.</li>
                    <li>Reports are coaching tools, not hiring predictions.</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-bold text-primary-contrast transition duration-300 ease-soft hover:bg-primary/92 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-press motion-reduce:transition-none"
                >
                  Return to interview
                </button>
              </div>
            </div>,
            portalTarget,
          )
        : null}
    </>
  );
}

export function AppShell({
  children,
  plan,
  user,
  className,
  canManageContent = false,
}: {
  children: React.ReactNode;
  plan: SidebarPlan;
  user: SidebarUser;
  className: string;
  canManageContent?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const portalTarget =
    typeof document === "undefined" ? null : document.body;
  const [collapsed, setCollapsed] = useState(false);
  const [cvSidebarState, setCvSidebarState] = useState({ pathname: "", expanded: false });
  const [loadedPreference, setLoadedPreference] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const interviewRoom = isInterviewRoom(pathname);
  const cvWorkspace = pathname === "/cv-resume";
  const sidebarCollapsed = cvWorkspace
    ? !(cvSidebarState.pathname === pathname && cvSidebarState.expanded)
    : collapsed;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored === "true") setCollapsed(true);
      if (stored === "false") setCollapsed(false);
      setLoadedPreference(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!loadedPreference) return;
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed, loadedPreference]);

  useEffect(() => {
    if (!accountOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [accountOpen]);

  async function confirmLogout() {
    setLoggingOut(true);
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (interviewRoom) {
    return (
      <div className={className}>
        <FocusRail />
        <div className="min-h-[100dvh] bg-surface pl-12">{children}</div>
      </div>
    );
  }

  return (
    <div className={classes(className, "relative")}>
      <DesktopSidebar
        collapsed={sidebarCollapsed}
        onToggle={() =>
          cvWorkspace
            ? setCvSidebarState((current) => ({
                pathname,
                expanded: current.pathname === pathname ? !current.expanded : true,
              }))
            : setCollapsed((current) => !current)
        }
        pathname={pathname}
        user={user}
        plan={plan}
        canManageContent={canManageContent}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <div
        className={classes(
          "min-h-[100dvh] bg-background pb-24 transition-[padding] duration-300 ease-soft motion-reduce:transition-none lg:pb-0",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[276px]",
        )}
      >
        <WorkspaceTopBar
          pathname={pathname}
          user={user}
          plan={plan}
          onOpenAccount={() => setAccountOpen(true)}
        />
        {children}
      </div>

      <MobileBottomNav pathname={pathname} />

      {accountOpen && portalTarget
        ? createPortal(
            <div>
              <AccountMenuPanel
                user={user}
                plan={plan}
                onClose={() => setAccountOpen(false)}
                onSignOut={() => {
                  setAccountOpen(false);
                  setConfirmingLogout(true);
                }}
              />
            </div>,
            portalTarget,
          )
        : null}

      {confirmingLogout && portalTarget
        ? createPortal(
            <SignOutDialog
              onCancel={() => setConfirmingLogout(false)}
              onConfirm={confirmLogout}
            />,
            portalTarget,
          )
        : null}

      {loggingOut ? (
        <LoadingOverlay
          title="Signing you out"
          message="We are closing your session and sending you back home."
        />
      ) : null}
    </div>
  );
}
