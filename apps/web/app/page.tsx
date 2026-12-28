"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Building2, Check, Eye, EyeOff, History, LayoutDashboard, Plus, ReceiptText, Wallet, X } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input, Label } from "@hyaw/ui";
import { money, seed, totals, type Entry, type Kind } from "../../../libs/finance/model";

type Tab = "Overview" | "Transactions" | "Debts" | "Capital" | "Approvals" | "Activity";
type Workspace = { id: string; name: string; entries: Entry[]; activity: string[] };
type Filter = "all" | "income" | "expense" | "repayment";

const tabs: Array<{ name: Tab; icon: typeof LayoutDashboard }> = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Transactions", icon: ReceiptText },
  { name: "Debts", icon: Wallet },
  { name: "Capital", icon: Building2 },
  { name: "Approvals", icon: Check },
  { name: "Activity", icon: History }
];

function RecordRow({ entry, onApprove, onReject }: { entry: Entry; onApprove: () => void; onReject: () => void }) {
  const positive = entry.kind === "income";
  return (
    <div className="grid grid-cols-12 items-center gap-3 border-b border-border px-5 py-4 last:border-b-0">
      <div className="col-span-1 hidden h-8 w-8 items-center justify-center rounded-md bg-muted text-primary sm:flex">
        {positive ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </div>
      <div className="col-span-7 min-w-0 sm:col-span-6">
        <p className="truncate text-sm font-medium">{entry.title}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {entry.date} · {entry.kind}{entry.status ? " · " + entry.status : ""}
        </p>
      </div>
      <p className="col-span-5 text-right text-sm font-semibold sm:col-span-3">{money(entry.amount)}</p>
      <div className="col-span-12 flex justify-end gap-2 sm:col-span-2">
        {entry.kind === "debt" && <Button size="sm" variant="outline">Repay</Button>}
        {entry.status === "pending" && (
          <>
            <Button size="sm" onClick={onApprove}><Check className="h-3 w-3" />Approve</Button>
            <Button size="sm" variant="destructive" onClick={onReject}><X className="h-3 w-3" /></Button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([
    { id: "demo", name: "Hyaw Technologies", entries: seed, activity: [] }
  ]);
  const [workspaceId, setWorkspaceId] = useState("demo");
  const [tab, setTab] = useState<Tab>("Overview");
  const [filter, setFilter] = useState<Filter>("all");
  const [hidden, setHidden] = useState(false);
  const [modal, setModal] = useState<Kind | "workspace" | null>(null);
  const [ready, setReady] = useState(false);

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
  const records = useMemo(() => {
    return workspace.entries.filter((entry) => {
      if (tab === "Transactions") {
        return ["income", "expense", "repayment"].includes(entry.kind) && (filter === "all" || entry.kind === filter);
      }
      if (tab === "Debts") return entry.kind === "debt";
      if (tab === "Capital") return entry.kind === "capital";
      if (tab === "Approvals") return entry.kind === "request";
      return ["income", "expense", "repayment"].includes(entry.kind);
    });
  }, [filter, tab, workspace.entries]);

  function record(entries: Entry[], message: string) {
    setWorkspaces((current) => current.map((item) => (
      item.id === workspace.id
        ? { ...item, entries, activity: [new Date().toLocaleString() + " · " + message, ...item.activity] }
        : item
    )));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    if (!title) return;

    if (modal === "workspace") {
      const next = { id: crypto.randomUUID(), name: title, entries: [], activity: [] };
      setWorkspaces((current) => [...current, next]);
      setWorkspaceId(next.id);
      setModal(null);
      return;
    }

    if (!modal) return;
    const amount = Number(form.get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return;

    const entry: Entry = {
      id: crypto.randomUUID(),
      title,
      kind: modal,
      amount,
      date: String(form.get("date") ?? new Date().toISOString().slice(0, 10)),
      ...(modal === "request" ? { status: "pending" as const } : {})
    };

    record([entry, ...workspace.entries], "Recorded " + title);
    setModal(null);
  }

  function decide(entry: Entry, status: Entry["status"]) {
    const updated = workspace.entries.map((item) => item.id === entry.id ? { ...item, status } : item);
    record(updated, (status === "approved" ? "Approved " : "Rejected ") + entry.title);
  }

  const openNew = () => {
    setModal(tab === "Debts" ? "debt" : tab === "Capital" ? "capital" : tab === "Approvals" ? "request" : "income");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen grid-cols-12">
        <aside className="col-span-12 border-b border-border bg-card p-4 lg:col-span-3 lg:min-h-screen lg:border-b-0 lg:border-r xl:col-span-2">
          <div className="flex items-center justify-between gap-3 lg:block">
            <div className="mb-6 text-xl font-semibold tracking-tight">
              <span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">h.</span>
              hyaw<span className="text-primary">.</span>
              <span className="ml-2 text-[10px] font-medium tracking-[0.18em] text-muted-foreground">FINANCE</span>
            </div>
            <select className="h-9 rounded-md border border-input bg-background px-2 text-xs lg:mb-6 lg:w-full" value={workspace.id} onChange={(event) => setWorkspaceId(event.target.value)}>
              {workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <Button className="mb-6 w-full justify-start" variant="outline" size="sm" onClick={() => setModal("workspace")}><Plus className="h-4 w-4" />New workspace</Button>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Management</p>
          <nav className="grid grid-cols-3 gap-1 lg:grid-cols-1">
            {tabs.map(({ name, icon: Icon }) => (
              <Button key={name} variant={tab === name ? "secondary" : "ghost"} size="sm" className="justify-start" onClick={() => { setTab(name); setFilter("all"); }}>
                <Icon className="h-4 w-4" /><span className="hidden lg:inline">{name}</span>
              </Button>
            ))}
          </nav>
          <div className="mt-8 hidden border-t border-border pt-4 text-xs text-muted-foreground lg:block">Demo mode<br /><span className="text-[11px]">Local browser data · no authentication</span></div>
        </aside>

        <main className="col-span-12 lg:col-span-9 xl:col-span-10">
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-4 p-4 md:p-6 lg:p-8">
            <header className="col-span-12 flex items-start justify-between gap-4 border-b border-border pb-6">
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground"><Building2 className="h-4 w-4" />{workspace.name}</p>
                <h1 className="text-3xl font-semibold tracking-tight">{tab}</h1>
                <p className="mt-1 text-sm text-muted-foreground">Manage your business finances with clarity.</p>
              </div>
              <Button onClick={openNew}><Plus className="h-4 w-4" /><span className="hidden sm:inline">New record</span></Button>
            </header>

            {tab === "Overview" && (
              <>
                <Card className="col-span-12 border-primary/20 bg-primary text-primary-foreground lg:col-span-8">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between text-sm text-primary-foreground/70">
                      Available cash
                      <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setHidden((value) => !value)} aria-label="Toggle balance">
                        {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <div className="mt-4 text-4xl font-semibold tracking-tight">{hidden ? "••••••" : money(summary.cash)}</div>
                    <p className="mt-2 text-xs text-primary-foreground/70">Income + contributions − expenses − repayments</p>
                  </CardContent>
                </Card>
                <Card className="col-span-12 border-border lg:col-span-4">
                  <CardHeader><CardTitle>Workspace status</CardTitle><CardDescription>Current financial records</CardDescription></CardHeader>
                  <CardContent><p className="text-2xl font-semibold">{workspace.entries.length}</p><p className="text-xs text-muted-foreground">Demo records</p></CardContent>
                </Card>
                <div className="col-span-12 grid grid-cols-12 gap-4">
                  <Card className="col-span-12 border-border sm:col-span-4"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Income</p><p className="mt-2 text-xl font-semibold text-success">{money(summary.income)}</p></CardContent></Card>
                  <Card className="col-span-12 border-border sm:col-span-4"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Expenses</p><p className="mt-2 text-xl font-semibold">{money(summary.expense)}</p></CardContent></Card>
                  <Card className="col-span-12 border-border sm:col-span-4"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Outstanding debt</p><p className="mt-2 text-xl font-semibold text-warning">{money(summary.debt)}</p></CardContent></Card>
                </div>
                <div className="col-span-12">
                  <p className="mb-3 text-sm font-semibold">Quick actions</p>
                  <div className="grid grid-cols-12 gap-3">
                    {([["income", "Record income"], ["expense", "Record expense"], ["debt", "Register debt"], ["request", "Request payment"]] as [Kind, string][]).map(([kind, label]) => (
                      <Button key={kind} variant="outline" className="col-span-12 justify-start sm:col-span-6 xl:col-span-3" onClick={() => setModal(kind)}><Plus className="h-4 w-4 text-primary" />{label}</Button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "Transactions" && (
              <div className="col-span-12 flex gap-2 border-b border-border pb-4">
                {(["all", "income", "expense", "repayment"] as Filter[]).map((value) => <Button key={value} size="sm" variant={filter === value ? "secondary" : "ghost"} onClick={() => setFilter(value)}>{value}</Button>)}
              </div>
            )}

            {tab !== "Activity" && (
              <Card className="col-span-12">
                <CardHeader className="border-b border-border">
                  <CardTitle>{tab === "Overview" ? "Recent transactions" : tab}</CardTitle>
                  <CardDescription>{tab === "Overview" ? "Latest recorded activity" : "Review and manage records"}</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {records.slice(0, tab === "Overview" ? 5 : undefined).map((entry) => (
                    <RecordRow key={entry.id} entry={entry} onApprove={() => decide(entry, "approved")} onReject={() => decide(entry, "rejected")} />
                  ))}
                  {records.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No records yet.</div>}
                </CardContent>
              </Card>
            )}

            {tab === "Activity" && (
              <Card className="col-span-12">
                <CardHeader className="border-b border-border"><CardTitle>Audit history</CardTitle><CardDescription>Changes made during this demo session</CardDescription></CardHeader>
                <CardContent className="divide-y divide-border p-0">
                  {workspace.activity.length ? workspace.activity.map((item, index) => <p key={index} className="px-5 py-4 text-sm text-muted-foreground">{item}</p>) : <p className="p-8 text-center text-sm text-muted-foreground">No activity yet.</p>}
                </CardContent>
              </Card>
            )}
          </div>
        </main>

        <Dialog open={modal !== null} onOpenChange={(open) => !open && setModal(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{modal === "workspace" ? "Create workspace" : "Record " + modal}</DialogTitle>
              <DialogDescription>Enter the details for this finance record.</DialogDescription>
            </DialogHeader>
            <form className="mt-5 grid gap-4" onSubmit={submit}>
              <div className="grid gap-2"><Label htmlFor="title">{modal === "workspace" ? "Company name" : "Description"}</Label><Input id="title" name="title" required autoFocus maxLength={160} /></div>
              {modal !== "workspace" && (
                <>
                  <div className="grid gap-2"><Label htmlFor="amount">Amount (ETB)</Label><Input id="amount" name="amount" type="number" min=".01" step=".01" required /></div>
                  <div className="grid gap-2"><Label htmlFor="date">Date</Label><Input id="date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div>
                </>
              )}
              <Button type="submit">Save record</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}