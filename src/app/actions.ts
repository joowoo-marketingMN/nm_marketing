"use server";

import { redirect } from "next/navigation";
import { login, logout } from "@/lib/auth";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const ok = username && password ? await login(username, password) : false;
  redirect(ok ? "/" : "/login?error=1");
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}
