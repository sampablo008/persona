"use client";

import { useCallback, useEffect, useState } from "react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useToast } from "@/components/Toast";
import type { Profile } from "@/schemas/profile";
import type { UserRole } from "@/schemas/role";

type UserRow = Profile & {
  suggestions_today: number;
  is_self: boolean;
};

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error("Failed to load users");
      const data = (await res.json()) as { users: UserRow[] };
      setUsers(data.users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setRole(userId: string, role: UserRole) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, role }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      showToast(data.error ?? "Update failed", "error");
      return;
    }
    showToast("Role updated", "success");
    await load();
  }

  if (loading) return <LoadingSkeleton variant="table" rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Promote operators to admin or demote admins to user.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Suggestions today</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr
                key={u.id}
                className="border-t border-zinc-200 dark:border-zinc-800"
              >
                <td className="px-4 py-3">{u.full_name ?? "—"}</td>
                <td className="px-4 py-3">{u.email ?? "—"}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      u.role === "admin"
                        ? "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">{u.suggestions_today}</td>
                <td className="px-4 py-3">
                  {u.is_self ? (
                    <span className="text-xs text-zinc-400">You</span>
                  ) : u.role === "admin" ? (
                    <button
                      type="button"
                      onClick={() => void setRole(u.id, "user")}
                      className="text-sm text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Demote to user
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void setRole(u.id, "admin")}
                      className="text-sm text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Promote to admin
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
