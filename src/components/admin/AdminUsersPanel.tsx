"use client";

import * as React from "react";
import type { AdminRole } from "@prisma/client";
import { Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import {
  createAdminUserAction,
  deleteAdminUserAction,
  updateAdminUserAction,
} from "@/app/admin/actions";
import type { AdminUserRow } from "@/components/admin/AdminTypes";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  useToast,
} from "@/components/ui";

export interface AdminUsersPanelProps {
  currentUserId: string;
  users: AdminUserRow[];
  onUpsertUser: (row: AdminUserRow) => void;
  onDeleteUser: (id: string) => void;
}

const ROLE_OPTIONS = [
  { value: "STAFF", label: "Staff (Operations & CMS)" },
  { value: "ADMIN", label: "Administrator (Full Access)" },
];

export function AdminUsersPanel({
  currentUserId,
  users,
  onUpsertUser,
  onDeleteUser,
}: AdminUsersPanelProps) {
  const { pushToast } = useToast();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AdminUserRow | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    role: "STAFF" as AdminRole,
    isActive: true,
  });

  const activeAdminCount = React.useMemo(
    () => users.filter((u) => u.role === "ADMIN" && u.isActive).length,
    [users]
  );

  const openCreate = () => {
    setEditingUser(null);
    setForm({
      name: "",
      email: "",
      password: "",
      role: "STAFF",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (user: AdminUserRow) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      isActive: user.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const payload: {
          name: string;
          email: string;
          role: AdminRole;
          isActive: boolean;
          password?: string;
        } = {
          name: form.name,
          email: form.email,
          role: form.role,
          isActive: form.isActive,
        };
        if (form.password.trim()) {
          payload.password = form.password;
        }

        const res = await updateAdminUserAction(editingUser.id, payload);
        if (!res.ok) {
          pushToast({
            tone: "error",
            title: "Could not update user",
            description: res.error.message,
          });
          return;
        }
        onUpsertUser(res.data);
        setModalOpen(false);
        pushToast({ tone: "success", title: "Account updated" });
      } else {
        const res = await createAdminUserAction({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        });
        if (!res.ok) {
          pushToast({
            tone: "error",
            title: "Could not create user",
            description: res.error.message,
          });
          return;
        }
        onUpsertUser(res.data);
        setModalOpen(false);
        pushToast({ tone: "success", title: "Staff/Admin account created" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user: AdminUserRow) => {
    setBusyId(user.id);
    try {
      const res = await deleteAdminUserAction(user.id);
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Cannot delete account",
          description: res.error.message,
        });
        return;
      }
      onDeleteUser(user.id);
      pushToast({ tone: "success", title: `Removed account ${user.email}` });
    } finally {
      setBusyId(null);
    }
  };

  const isEditingSelf = editingUser?.id === currentUserId;
  const isLastActiveAdmin =
    Boolean(editingUser) &&
    editingUser?.role === "ADMIN" &&
    editingUser?.isActive &&
    activeAdminCount <= 1;

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-2xl text-[#4A3728]">
                Staff &amp; Administrator Accounts
              </CardTitle>
              <Badge variant="rust">ADMIN ONLY</Badge>
            </div>
            <CardDescription>
              Manage hospitality staff and administrator credentials. Self-demotion,
              self-deactivation, and removing the last active administrator are
              automatically prevented.
            </CardDescription>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={openCreate}
          >
            Add Team Account
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {users.map((user) => {
            const isSelf = user.id === currentUserId;
            const cannotDelete =
              isSelf || (user.role === "ADMIN" && user.isActive && activeAdminCount <= 1);

            return (
              <div
                key={user.id}
                className="flex flex-col gap-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl font-semibold text-[#4A3728]">
                      {user.name}
                    </span>
                    <Badge variant={user.role === "ADMIN" ? "rust" : "mocha"}>
                      {user.role}
                    </Badge>
                    <Badge variant={user.isActive ? "sage" : "outline"}>
                      {user.isActive ? "Active" : "Deactivated"}
                    </Badge>
                    {isSelf ? <Badge variant="oat">You</Badge> : null}
                  </div>
                  <p className="text-sm text-[#2A2A2A]/85">{user.email}</p>
                  <p className="text-xs text-[#2A2A2A]/70">
                    Last sign-in:{" "}
                    {user.lastLoginAt
                      ? user.lastLoginAt.slice(0, 16).replace("T", " ")
                      : "Never"}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => openEdit(user)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={cannotDelete}
                    loading={busyId === user.id}
                    leftIcon={
                      <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                    }
                    onClick={() => handleDelete(user)}
                    aria-label={`Delete user ${user.email}`}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit Account: ${editingUser.name}` : "Add Team Account"}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          />
          <Input
            label="Work Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          />
          <Input
            label={editingUser ? "New Password (leave blank to keep current)" : "Password"}
            type="password"
            required={!editingUser}
            minLength={8}
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
          />
          <Select
            label="Role"
            value={form.role}
            options={ROLE_OPTIONS}
            disabled={isEditingSelf || isLastActiveAdmin}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, role: e.target.value as AdminRole }))
            }
          />

          <label className="flex items-center gap-2.5 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-3.5 text-sm text-[#4A3728]">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={isEditingSelf || isLastActiveAdmin}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-[#A44A3F]"
            />
            <span>Account Active (can sign in)</span>
          </label>

          {isEditingSelf || isLastActiveAdmin ? (
            <div className="flex items-start gap-2 rounded-lg bg-[#EDE4D7] p-3 text-xs text-[#4A3728]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]" aria-hidden="true" />
              <span>
                {isEditingSelf
                  ? "You cannot demote or deactivate your own signed-in administrator account."
                  : "At least one active administrator account must remain enabled."}
              </span>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingUser ? "Save Account" : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
