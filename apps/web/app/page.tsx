"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Building2, Check, Eye, EyeOff, History, LayoutDashboard, Menu, Plus, ReceiptText, Wallet, X } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Sheet, SheetContent, SheetTitle } from "@hyaw/ui";
import { money, seed, totals, type Entry, type Kind } from "../../../libs/finance/model";

type Tab = "Overview" | "Transactions" | "Debts" | "Capital" | "Approvals" | "Activity";
type Filter = "all" | "income" | "expense" | "repayment";
type Workspace = { id: string; name: string; entries: Entry[]; activity: string[] };

const tabs: Array<{ name: Tab; icon: typeof LayoutDashboard }> = [
  { name: "Overview", icon: LayoutDashboard }, { name: "Transactions", icon: ReceiptText },
  { name: "Debts", icon: Wallet }, { name: "Capital", icon: Building2 },
  { name: "Approvals", icon: Check }, { name: "Activity", icon: History }
];


type SidebarContentProps = {
  workspaces: Workspace[];
  workspaceId: string;
  activeTab: Tab;
  onWorkspaceChange: (workspaceId: string) => void;
  onCreateWorkspace: () => void;
  onTabChange: (tab: Tab) => void;
};

function SidebarContent({
  workspaces,
  workspaceId,
  activeTab,
  onWorkspaceChange,
  onCreateWorkspace,
  onTabChange
}: SidebarContentProps) {
  return (
    <div className="sidebar-content">
      <div className="brand"><span>h.</span> hyaw<span className="brand-accent">.</span><small>FINANCE</small></div>
      <Select value={workspaceId} onValueChange={onWorkspaceChange}>
        <SelectTrigger className="workspace-select" aria-label="Select workspace">
          <SelectValue placeholder="Select workspace" />
        </SelectTrigger>
        <SelectContent>
          {workspaces.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button className="workspace-button" variant="outline" size="sm" onClick={onCreateWorkspace}><Plus className="h-4 w-4" />New workspace</Button>
      <p className="nav-label">Management</p>
      <nav className="sidebar-nav">
        {tabs.map(({ name, icon: Icon }) => (
          <Button key={name} variant={activeTab === name ? "secondary" : "ghost"} size="sm" className="nav-item" onClick={() => onTabChange(name)}>
            <Icon className="h-4 w-4" /><span>{name}</span>
          </Button>
        ))}
      </nav>
      <div className="sidebar-note">Demo mode<br /><span>Local browser data · no authentication</span></div>
    </div>
  );
}

function TransactionTable({ records, onApprove, onReject }: { records: Entry[]; onApprove: (entry: Entry) => void; onReject: (entry: Entry) => void }) {
  return (
    <div className="table-scroll">
      <table className="transactions-table">
        <thead><tr><th>Description</th><th>Date</th><th>Type</th><th className="amount-cell">Amount</th><th className="actions-cell" aria-label="Actions" /></tr></thead>
        <tbody>
          {records.map((entry) => (
            <tr key={entry.id}>
              <td><div className="description-cell"><span className={entry.kind === "income" ? "transaction-icon income" : "transaction-icon"}>{entry.kind === "income" ? <ArrowDownLeft /> : <ArrowUpRight />}</span><span className="truncate">{entry.title}</span></div></td>
              <td>{entry.date}</td>
              <td><span className="type-label">{entry.kind}{entry.status ? " · " + entry.status : ""}</span></td>
              <td className="amount-cell">{money(entry.amount)}</td>
              <td className="actions-cell">{entry.kind === "debt" && <Button size="sm" variant="outline">Repay</Button>}{entry.status === "pending" && <span className="row-actions"><Button size="sm" onClick={() => onApprove(entry)}><Check className="h-3 w-3" />Approve</Button><Button size="sm" variant="destructive" onClick={() => onReject(entry)}><X className="h-3 w-3" /></Button></span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {records.length === 0 && <div className="empty-state">No records yet.</div>}
    </div>
  );
}

export default function Page() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([{ id: "demo", name: "Hyaw Technologies", entries: seed, activity: [] }]);
  const [workspaceId, setWorkspaceId] = useState("demo");
  const [tab, setTab] = useState<Tab>("Overview");
  const [filter, setFilter] = useState<Filter>("all");
  const [hidden, setHidden] = useState(false);
  const [modal, setModal] = useState<Kind | "workspace" | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("hyaw-demo-v1");
      if (stored) {
        const parsed = JSON.parse(stored) as { spaces?: Workspace[]; active?: string };
        if (parsed.spaces?.length) setWorkspaces(parsed.spaces);
        if (parsed.active) setWorkspaceId(parsed.active);
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("hyaw-demo-v1", JSON.stringify({ spaces: workspaces, active: workspaceId }));
  }, [ready, workspaces, workspaceId]);

  const workspace = workspaces.find((item) => item.id === workspaceId) ?? workspaces[0];
  const summary = useMemo(() => totals(workspace.entries), [workspace.entries]);
  const records = useMemo(() => workspace.entries.filter((entry) => {
    if (tab === "Transactions") return ["income", "expense", "repayment"].includes(entry.kind) && (filter === "all" || entry.kind === filter);
    if (tab === "Debts") return entry.kind === "debt";
    if (tab === "Capital") return entry.kind === "capital";
    if (tab === "Approvals") return entry.kind === "request";
    return ["income", "expense", "repayment"].includes(entry.kind);
  }), [filter, tab, workspace.entries]);

  function record(entries: Entry[], message: string) {
    setWorkspaces((current) => current.map((item) => item.id === workspace.id ? { ...item, entries, activity: [new Date().toLocaleString() + " · " + message, ...item.activity] } : item));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    if (!title) return;
    if (modal === "workspace") {
      const next = { id: crypto.randomUUID(), name: title, entries: [], activity: [] };
      setWorkspaces((current) => [...current, next]); setWorkspaceId(next.id); setModal(null); return;
    }
    if (!modal) return;
    const amount = Number(form.get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const entry: Entry = { id: crypto.randomUUID(), title, kind: modal, amount, date: String(form.get("date") ?? new Date().toISOString().slice(0, 10)), ...(modal === "request" ? { status: "pending" as const } : {}) };
    record([entry, ...workspace.entries], "Recorded " + title); setModal(null);
  }

  function decide(entry: Entry, status: Entry["status"]) {
    record(workspace.entries.map((item) => item.id === entry.id ? { ...item, status } : item), (status === "approved" ? "Approved " : "Rejected ") + entry.title);
  }

  function handleTabChange(nextTab: Tab) {
    setTab(nextTab);
    setFilter("all");
    setMobileMenuOpen(false);
  }

  const openNew = () => setModal(tab === "Debts" ? "debt" : tab === "Capital" ? "capital" : tab === "Approvals" ? "request" : "income");

  return (
    <div className="app-shell">
      <aside className="sidebar desktop-sidebar">
        <SidebarContent
          workspaces={workspaces}
          workspaceId={workspace.id}
          activeTab={tab}
          onWorkspaceChange={setWorkspaceId}
          onCreateWorkspace={() => setModal("workspace")}
          onTabChange={handleTabChange}
        />
      </aside>

      <div className="mobile-navigation">
        <div className="mobile-header">
          <div className="brand mobile-brand"><span>h.</span> hyaw<span className="brand-accent">.</span><small>FINANCE</small></div>
          <Button className="mobile-menu-trigger" variant="outline" size="icon" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation">
            <Menu className="h-4 w-4" />
          </Button>
        </div>
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="mobile-sheet">
            <SheetTitle className="sr-only">Finance navigation</SheetTitle>
            <SidebarContent
              workspaces={workspaces}
              workspaceId={workspace.id}
              activeTab={tab}
              onWorkspaceChange={setWorkspaceId}
              onCreateWorkspace={() => setModal("workspace")}
              onTabChange={handleTabChange}
            />
          </SheetContent>
        </Sheet>
      </div>

      <main className="main-area">
        <div className="content-shell">
          <header className="page-header"><div><p className="eyebrow"><Building2 className="h-4 w-4" />{workspace.name}</p><h1>{tab}</h1><p className="subtitle">Manage your business finances with clarity.</p></div><Button onClick={openNew}><Plus className="h-4 w-4" /><span>New record</span></Button></header>

          {tab === "Overview" && <section className="overview-grid">
            <Card className="cash-card"><CardContent><div className="cash-label">Available cash<Button variant="ghost" size="icon" className="cash-toggle" onClick={() => setHidden((value) => !value)} aria-label="Toggle balance">{hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button></div><div className="cash-value">{hidden ? "••••••" : money(summary.cash)}</div><p>Income + contributions − expenses − repayments</p></CardContent></Card>
            <Card className="status-card"><CardHeader><CardTitle>Workspace status</CardTitle><CardDescription>Current financial records</CardDescription></CardHeader><CardContent><strong className="status-number">{workspace.entries.length}</strong><span className="muted-copy">Demo records</span></CardContent></Card>
            <div className="summary-grid"><Card><CardContent><span className="metric-label">Income</span><strong className="metric-value accent-text">{money(summary.income)}</strong></CardContent></Card><Card><CardContent><span className="metric-label">Expenses</span><strong className="metric-value">{money(summary.expense)}</strong></CardContent></Card><Card><CardContent><span className="metric-label">Outstanding debt</span><strong className="metric-value warning-text">{money(summary.debt)}</strong></CardContent></Card></div>
            <div className="quick-section"><p className="section-label">Quick actions</p><div className="quick-actions">{([["income", "Record income"], ["expense", "Record expense"], ["debt", "Register debt"], ["request", "Request payment"]] as [Kind, string][]).map(([kind, label]) => <Button key={kind} variant="outline" className="quick-action" onClick={() => setModal(kind)}><Plus className="h-4 w-4" />{label}</Button>)}</div></div>
          </section>}

          {tab === "Transactions" && <div className="filters">{(["all", "income", "expense", "repayment"] as Filter[]).map((value) => <Button key={value} size="sm" variant={filter === value ? "secondary" : "ghost"} onClick={() => setFilter(value)}>{value}</Button>)}</div>}

          {tab !== "Activity" && <Card className="transactions-card"><CardHeader><CardTitle>{tab === "Overview" ? "Recent transactions" : tab}</CardTitle><CardDescription>{tab === "Overview" ? "Latest recorded activity" : "Review and manage records"}</CardDescription></CardHeader><CardContent className="table-content"><TransactionTable records={records.slice(0, tab === "Overview" ? 5 : undefined)} onApprove={(entry) => decide(entry, "approved")} onReject={(entry) => decide(entry, "rejected")} /></CardContent></Card>}

          {tab === "Activity" && <Card className="transactions-card"><CardHeader><CardTitle>Audit history</CardTitle><CardDescription>Changes made during this demo session</CardDescription></CardHeader><CardContent className="activity-list">{workspace.activity.length ? workspace.activity.map((item, index) => <p key={index}>{item}</p>) : <p className="empty-state">No activity yet.</p>}</CardContent></Card>}
        </div>
      </main>

      <Dialog open={modal !== null} onOpenChange={(open) => !open && setModal(null)}><DialogContent className="record-dialog"><DialogHeader><DialogTitle>{modal === "workspace" ? "Create workspace" : "Record " + modal}</DialogTitle><DialogDescription>Enter the details for this finance record.</DialogDescription></DialogHeader><form className="modal-form" onSubmit={submit}><div><Label htmlFor="title">{modal === "workspace" ? "Company name" : "Description"}</Label><Input id="title" name="title" required autoFocus maxLength={160} /></div>{modal !== "workspace" && <><div><Label htmlFor="amount">Amount (ETB)</Label><Input id="amount" name="amount" type="number" min=".01" step=".01" required /></div><div><Label htmlFor="date">Date</Label><Input id="date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div></>}<Button type="submit">Save record</Button></form></DialogContent></Dialog>
    </div>
  );
}