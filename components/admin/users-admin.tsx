"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
  isActive: boolean;
  createdAt: string;
}

export function UsersAdmin({ users }: { users: UserRow[] }) {
  const [draft, setDraft] = useState({
    email: "",
    name: "",
    password: "",
    role: "user" as "admin" | "user",
  });
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="glass">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="text-sm">{u.email}</TableCell>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === "admin" ? "brand" : "secondary"}>
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.isActive ? (
                      <Badge variant="success">active</Badge>
                    ) : (
                      <Badge variant="outline">inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        startTransition(async () => {
                          const res = await fetch(`/api/admin/users/${u.id}`, {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ isActive: !u.isActive }),
                          });
                          if (!res.ok) {
                            toast.error("Update failed");
                            return;
                          }
                          toast.success(u.isActive ? "Deactivated" : "Reactivated");
                          router.refresh();
                        });
                      }}
                    >
                      {u.isActive ? "Deactivate" : "Reactivate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="glass h-fit">
        <CardHeader>
          <CardTitle className="text-base">Add user</CardTitle>
          <CardDescription>Send them the temp password offline.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Temp password</Label>
            <Input
              type="text"
              value={draft.password}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Role</Label>
            <Select
              value={draft.role}
              onValueChange={(v) => setDraft({ ...draft, role: v as "admin" | "user" })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="brand"
            className="w-full"
            disabled={pending || !draft.email || !draft.password || !draft.name}
            onClick={() => {
              startTransition(async () => {
                const res = await fetch("/api/admin/users", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(draft),
                });
                if (!res.ok) {
                  const body = await res.json().catch(() => ({}));
                  toast.error(body?.error ?? "Create failed");
                  return;
                }
                toast.success("User added");
                setDraft({ email: "", name: "", password: "", role: "user" });
                router.refresh();
              });
            }}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Add user
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
