import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from "@tanstack/react-table";
import { Skull, Terminal, RefreshCw, Search } from "lucide-react";
import { Session, useSessionStore } from "../../store/sessions";
import { useSessionActions } from "../../hooks/useSession";
import { StatusDot, StatusBadge, TH, TD, Btn } from "../common/StatusDot";

const OS_ICON: Record<string, string> = {
  windows: "🪟",
  linux:   "🐧",
  darwin:  "🍎",
};

interface Props {
  onSelect: (session: Session) => void;
}

export default function SessionTable({ onSelect }: Props) {
  const { sessions, selectedId, loading } = useSessionStore();
  const { refresh, killSession } = useSessionActions();
  const [sorting, setSorting]   = useState<SortingState>([]);
  const [filter, setFilter]     = useState("");

  const columns = useMemo<ColumnDef<Session>[]>(() => [
    {
      id: "select",
      header: () => <input type="checkbox" style={{ accentColor: "var(--blood-vivid)" }} />,
      cell: () => <input type="checkbox" onClick={(e) => e.stopPropagation()} style={{ accentColor: "var(--blood-vivid)" }} />,
      size: 36,
      enableSorting: false,
    },
    {
      accessorKey: "id",
      header: "ID",
      cell: (i) => (
        <span className="font-mono text-[12px]" style={{ color: "var(--blood-vivid)" }}>
          {i.getValue<string>().slice(0, 8)}
        </span>
      ),
    },
    {
      accessorKey: "name",
      header: "NAME",
      cell: (i) => <span className="font-mono text-[12px]">{i.getValue<string>()}</span>,
    },
    {
      id: "os",
      header: "OS / ARCH",
      accessorFn: (r) => `${r.os}/${r.arch}`,
      cell: (i) => {
        const [os, arch] = i.getValue<string>().split("/");
        return (
          <span className="font-mono text-[11px] flex items-center gap-1.5" style={{ color: "var(--text-secondary)" }}>
            {OS_ICON[os] ?? "💻"} {os}/{arch}
          </span>
        );
      },
    },
    {
      accessorKey: "hostname",
      header: "HOSTNAME",
      cell: (i) => <span className="font-mono text-[12px]">{i.getValue<string>()}</span>,
    },
    {
      accessorKey: "username",
      header: "USER",
      cell: (i) => <span className="font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>{i.getValue<string>()}</span>,
    },
    {
      accessorKey: "transport",
      header: "TRANSPORT",
      cell: (i) => (
        <span
          className="font-mono text-[10px] px-2 py-0.5 rounded border uppercase font-bold"
          style={{ background: "var(--blood-dim)", borderColor: "var(--blood)", color: "var(--blood-vivid)" }}
        >
          {i.getValue<string>()}
        </span>
      ),
    },
    {
      accessorKey: "remoteAddress",
      header: "REMOTE ADDR",
      cell: (i) => <span className="font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>{i.getValue<string>()}</span>,
    },
    {
      accessorKey: "lastCheckin",
      header: "LAST CHECK-IN",
      cell: (i) => {
        const v = i.getValue<string>();
        return (
          <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>{v}</span>
        );
      },
    },
    {
      id: "status",
      header: "STATUS",
      accessorFn: (r) => r.isDead ? "dead" : "alive",
      cell: (i) => <StatusBadge kind={i.getValue<"alive" | "dead">()} />,
    },
    {
      id: "actions",
      header: "ACTIONS",
      enableSorting: false,
      cell: (i) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Btn size="sm" variant="ghost" onClick={() => onSelect(i.row.original)}>
            <Terminal size={11} /> SHELL
          </Btn>
          <Btn
            size="sm"
            variant="danger"
            onClick={() => killSession(i.row.original.id)}
            title="Kill session"
          >
            <Skull size={11} />
          </Btn>
        </div>
      ),
    },
  ], [killSession, onSelect]);

  const table = useReactTable({
    data: sessions,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <div className="relative flex items-center">
          <Search size={13} className="absolute left-2.5" style={{ color: "var(--text-muted)" }} />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search sessions…"
            className="pl-8 pr-3 py-1.5 rounded border font-mono text-[12px] outline-none w-52"
            style={{ background: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
            onFocus={(e) => ((e.target as HTMLInputElement).style.borderColor = "var(--blood-bright)")}
            onBlur={(e)  => ((e.target as HTMLInputElement).style.borderColor = "var(--border)")}
          />
        </div>
        <Btn size="sm" variant="ghost" onClick={refresh}>
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> REFRESH
        </Btn>
        <Btn size="sm" variant="danger">KILL SELECTED</Btn>

        <span
          className="ml-auto font-mono text-[10px] px-2 py-0.5 rounded border"
          style={{ background: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.4)", color: "#22c55e" }}
        >
          {sessions.filter((s) => !s.isDead).length} ALIVE
        </span>
        <span
          className="font-mono text-[10px] px-2 py-0.5 rounded border"
          style={{ background: "var(--blood-dim)", borderColor: "var(--blood)", color: "var(--blood-vivid)" }}
        >
          {sessions.filter((s) => s.isDead).length} DEAD
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <TH key={h.id}>
                    <div
                      className={h.column.getCanSort() ? "cursor-pointer select-none flex items-center gap-1" : ""}
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {{ asc: " ↑", desc: " ↓" }[h.column.getIsSorted() as string] ?? ""}
                    </div>
                  </TH>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                  {loading ? "Loading sessions…" : "No sessions — waiting for implant callbacks"}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className="cursor-pointer transition-colors"
                  style={{
                    background: selectedId === row.original.id ? "rgba(139,0,0,0.12)" : "transparent",
                  }}
                  onMouseEnter={(e) => {
                    if (selectedId !== row.original.id)
                      (e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)";
                  }}
                  onMouseLeave={(e) => {
                    if (selectedId !== row.original.id)
                      (e.currentTarget as HTMLTableRowElement).style.background = "transparent";
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TD key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TD>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
