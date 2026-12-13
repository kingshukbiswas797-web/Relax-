"use client";

import * as React from "react";
import { Lock, Pencil, Plus, Shield, UserCheck } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch } from "./adminApi";
import type { AdminProfile, AdminRole, AdminUserDTO } from "./AdminTypes";

export interface AdminUsersPanelProps {
  currentAdmin: AdminProfile;
}

export function AdminUsersPanel({ currentAdmin }: AdminUsersPanelProps) {
  const { showToast } = useToast();
  const isAdmin = currentAdmin.role === "ADMIN";

  const [users, setUsers] = React.useState<AdminUserDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminUserDTO | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    role: "STAFF" as AdminRole,
    isActive: true,
  });

  const loadUsers = React.useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<AdminUserDTO[]>("/api/admin/users");
      setUsers(res.data);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load admin users."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      if (!isAdmin) {
        await Promise.resolve();
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await adminFetch<AdminUserDTO[]>("/api/admin/users");
        if (!active) return;
        setUsers(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load admin users."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <Card elevated>
        <CardContent className="flex items-start gap-3 py-8">
          <Lock className="mt-0.5 h-6 w-6 shrink-0 text-[#A44A3F]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
              Admin Users &amp; Roles (ADMIN Only)
            </h2>
            <p className="text-sm text-[#5C534B]">
              Creating staff accounts, changing roles, or deactivating access is restricted to <strong>ADMIN</strong> accounts.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setForm({
      name: "",
      email: "",
      password: "",
      role: "STAFF",
      isActive: true,
    });
    setModalOpen(true);
  }

  function openEdit(user: AdminUserDTO) {
    setEditing(user);
    setFormError(null);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      isActive: user.isActive,
    });
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!editing && form.password.length < 8) {
      setFormError("Password must be at least 8 characters for a new user.");
      return;
    }
    if (editing && form.password && form.password.length < 8) {
      setFormError("New password must be at least 8 characters (or leave blank to keep current).");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          role: form.role,
          isActive: form.isActive,
        };
        if (form.password) {
          body.password = form.password;
        }
        await adminFetch(`/api/admin/users/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: `Updated ${form.name}`, variant: "success" });
      } else {
        await adminFetch("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
            role: form.role,
            isActive: form.isActive,
          }),
        });
        showToast({ title: `Created ${form.name}`, variant: "success" });
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(
        err instanceof AdminApiError ? err.message : "Failed to save user."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Staff &amp; Admin Accounts
          </h2>
          <p className="text-sm text-[#5C534B]">
            Role changes, password resets, or deactivations immediately revoke existing login sessions.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Staff / Admin
        </Button>
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadUsers()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {users.map((user) => {
            const isSelf = user.id === currentAdmin.id;
            return (
              <Card key={user.id} elevated>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                          {user.name}
                        </h3>
                        {isSelf && <Badge variant="outline">You</Badge>}
                      </div>
                      <p className="text-sm text-[#5C534B]">{user.email}</p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={user.role === "ADMIN" ? "mocha" : "default"}>
                        {user.role === "ADMIN" ? (
                          <Shield className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <UserCheck className="h-3 w-3" aria-hidden="true" />
                        )}
                        {user.role}
                      </Badge>
                      <Badge variant={user.isActive ? "sage" : "cancelled"}>
                        {user.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-xs text-[#5C534B]">
                    Last sign-in:{" "}
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString("en-IN")
                      : "Never"}
                  </p>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(user)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Account
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Account: ${editing.name}` : "Create Staff or Admin Account"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {formError}
            </p>
          )}

          <Input
            label="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />

          <Input
            type="email"
            label="Email Address"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />

          <Input
            type="password"
            label={editing ? "Reset Password (leave blank to keep)" : "Password (min 8 chars)"}
            required={!editing}
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />

          <Select
            label="Role"
            value={form.role}
            disabled={editing?.id === currentAdmin.id}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as AdminRole }))
            }
            options={[
              { value: "STAFF", label: "STAFF (Menu, Rooms, Enquiries, Media, Reviews)" },
              { value: "ADMIN", label: "ADMIN (Full access including Settings & Users)" },
            ]}
            helperText={
              editing?.id === currentAdmin.id
                ? "You cannot demote your own active ADMIN account."
                : undefined
            }
          />

          <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={editing?.id === currentAdmin.id}
              onChange={(e) =>
                setForm((f) => ({ ...f, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-[#A44A3F]"
            />
            Account is active
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E6DDD0] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {editing ? "Save Account" : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
