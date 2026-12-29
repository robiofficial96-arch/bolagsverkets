"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type {
  BoardMemberRecord,
  CompanyRecord,
  ShareholderRecord,
} from "@/types/registry";

interface CompanyPeopleModalProps {
  company: CompanyRecord | null;
  members: BoardMemberRecord[];
  shareholders: ShareholderRecord[];
  onClose: () => void;
  onMemberAdded: (member: BoardMemberRecord) => void;
  onMemberDeleted: (id: string) => void;
  onShareholderAdded: (sh: ShareholderRecord) => void;
  onShareholderDeleted: (id: string) => void;
}

export function CompanyPeopleModal({
  company,
  members,
  shareholders,
  onClose,
  onMemberAdded,
  onMemberDeleted,
  onShareholderAdded,
  onShareholderDeleted,
}: CompanyPeopleModalProps) {
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("Board Member");
  const [appointedDate, setAppointedDate] = useState("");
  const [residence, setResidence] = useState("");

  const [shName, setShName] = useState("");
  const [holderType, setHolderType] = useState<"Person" | "Organization">(
    "Person"
  );
  const [sharesCount, setSharesCount] = useState("");
  const [ownershipPercent, setOwnershipPercent] = useState("");
  const [votingPercent, setVotingPercent] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!company) return null;

  const companyMembers = members.filter((m) => m.company_id === company.id);
  const companyShareholders = shareholders.filter(
    (s) => s.company_id === company.id
  );

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company_id: company.id,
        full_name: fullName,
        role,
        appointed_date: appointedDate,
        residence,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add board member.");
      return;
    }
    onMemberAdded(data.member as BoardMemberRecord);
    setFullName("");
    setAppointedDate("");
    setResidence("");
  };

  const handleDeleteMember = async (id: string) => {
    const res = await fetch(`/api/admin/members?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) onMemberDeleted(id);
  };

  const handleAddShareholder = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/shareholders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company_id: company.id,
        name: shName,
        holder_type: holderType,
        shares_count: sharesCount,
        ownership_percent: ownershipPercent,
        voting_percent: votingPercent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add shareholder.");
      return;
    }
    onShareholderAdded(data.shareholder as ShareholderRecord);
    setShName("");
    setSharesCount("");
    setOwnershipPercent("");
    setVotingPercent("");
  };

  const handleDeleteShareholder = async (id: string) => {
    const res = await fetch(
      `/api/admin/shareholders?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) onShareholderDeleted(id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-card rounded-sm border border-border shadow-lg w-full max-w-3xl my-8 overflow-hidden">
        <div className="h-1.5 bg-primary" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-primary">
              Board Members &amp; Shareholders
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.name} ({company.org_number})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {error && (
            <div className="p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Board Members Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-primary uppercase tracking-wider">
              Board Members &amp; Management ({companyMembers.length})
            </h3>
            <div className="border border-border rounded divide-y divide-border">
              {companyMembers.length === 0 ? (
                <p className="p-3 text-xs text-muted-foreground">
                  No board members added yet.
                </p>
              ) : (
                companyMembers.map((m) => (
                  <div
                    key={m.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{m.full_name}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        &mdash; {m.role}
                      </span>
                      {m.residence && (
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          ({m.residence})
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(m.id)}
                      className="p-1.5 text-destructive hover:bg-destructive/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddMember}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2"
            >
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name *"
                className="reg-input py-1.5! text-sm! sm:col-span-2"
                required
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role *"
                className="reg-input py-1.5! text-sm!"
                required
              />
              <input
                type="text"
                value={residence}
                onChange={(e) => setResidence(e.target.value)}
                placeholder="City"
                className="reg-input py-1.5! text-sm!"
              />
              <button
                type="submit"
                className="reg-btn-navy text-xs! py-1.5! px-3!"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
          </div>

          {/* Shareholders Section */}
          <div className="space-y-3 pt-4 border-t border-border">
            <h3 className="text-sm font-bold text-primary uppercase tracking-wider">
              Shareholders ({companyShareholders.length})
            </h3>
            <div className="border border-border rounded divide-y divide-border">
              {companyShareholders.length === 0 ? (
                <p className="p-3 text-xs text-muted-foreground">
                  No shareholders added yet.
                </p>
              ) : (
                companyShareholders.map((s) => (
                  <div
                    key={s.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{s.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {" "}
                        ({s.holder_type})
                      </span>
                      {s.ownership_percent !== null && (
                        <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded bg-muted">
                          {s.ownership_percent}%
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteShareholder(s.id)}
                      className="p-1.5 text-destructive hover:bg-destructive/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddShareholder}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2"
            >
              <input
                type="text"
                value={shName}
                onChange={(e) => setShName(e.target.value)}
                placeholder="Name *"
                className="reg-input py-1.5! text-sm! sm:col-span-2"
                required
              />
              <select
                value={holderType}
                onChange={(e) =>
                  setHolderType(e.target.value as "Person" | "Organization")
                }
                className="reg-input py-1.5! text-sm!"
              >
                <option value="Person">Person</option>
                <option value="Organization">Organization</option>
              </select>
              <input
                type="number"
                value={sharesCount}
                onChange={(e) => setSharesCount(e.target.value)}
                placeholder="Shares"
                className="reg-input py-1.5! text-sm!"
              />
              <input
                type="number"
                step="0.01"
                value={ownershipPercent}
                onChange={(e) => {
                  setOwnershipPercent(e.target.value);
                  if (!votingPercent) setVotingPercent(e.target.value);
                }}
                placeholder="%"
                className="reg-input py-1.5! text-sm!"
              />
              <button
                type="submit"
                className="reg-btn-navy text-xs! py-1.5! px-3!"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
