'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { FormState } from '@/components/ui/form';
import { audit } from '@/lib/audit';
import { hashPassword, requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { isStaffRole, ROLE_LABELS, STAFF_ROLES } from '@/lib/permissions';
import { emailField, formErrors, passwordField } from '@/lib/validation';

const roleField = z.enum(STAFF_ROLES, 'Choose a role');
const idField = z.string().min(1).max(40);

/** Loads the account being changed and makes sure it is a staff account, never a customer. */
async function staffTarget(id: string) {
  const target = await db.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, name: true } });
  return target && isStaffRole(target.role) ? target : null;
}

/** True when removing this account's Super Admin powers would leave nobody able to manage the system. */
async function isLastActiveSuperAdmin(id: string) {
  const others = await db.user.count({ where: { role: 'SUPER_ADMIN', isActive: true, id: { not: id } } });
  return others === 0;
}

export async function createStaff(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireStaff('users.manage');
  const parsed = z
    .object({ name: z.string().trim().min(2, 'Enter the full name').max(120), email: emailField, role: roleField, password: passwordField })
    .safeParse({ name: fd.get('name'), email: fd.get('email'), role: fd.get('role'), password: fd.get('password') });
  if (!parsed.success) return formErrors(parsed.error);
  const { name, email, role, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { ok: false, message: 'Please check the highlighted fields.', errors: { email: 'An account with this email already exists' } };

  const created = await db.user.create({ data: { name, email, role, passwordHash: await hashPassword(password) }, select: { id: true } });
  await audit(admin.id, 'staff.create', 'User', created.id, { role });
  revalidatePath('/admin/users');
  return { ok: true, message: `${name} was added as ${ROLE_LABELS[role]}. Share the password with them privately.` };
}

export async function changeStaffRole(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireStaff('users.manage');
  const parsed = z.object({ id: idField, role: roleField }).safeParse({ id: fd.get('id'), role: fd.get('role') });
  if (!parsed.success) return formErrors(parsed.error);
  const target = await staffTarget(parsed.data.id);
  if (!target) return { ok: false, message: 'That staff account was not found.' };
  if (target.id === admin.id) return { ok: false, message: 'You cannot change your own role.' };
  if (target.role === parsed.data.role) return { ok: true, message: 'No change.' };
  if (target.role === 'SUPER_ADMIN' && target.isActive && (await isLastActiveSuperAdmin(target.id))) {
    return { ok: false, message: 'There must always be at least one active Super Admin.' };
  }

  // Raising the version signs them out, so the new role applies from their next sign-in.
  await db.user.update({ where: { id: target.id }, data: { role: parsed.data.role, sessionVersion: { increment: 1 } } });
  await audit(admin.id, 'staff.role', 'User', target.id, { from: target.role, to: parsed.data.role });
  revalidatePath('/admin/users');
  return { ok: true, message: `Role changed to ${ROLE_LABELS[parsed.data.role]}.` };
}

export async function setStaffActive(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireStaff('users.manage');
  const parsed = z.object({ id: idField, active: z.enum(['true', 'false']) }).safeParse({ id: fd.get('id'), active: fd.get('active') });
  if (!parsed.success) return { ok: false, message: 'Something was missing. Please try again.' };
  const active = parsed.data.active === 'true';
  const target = await staffTarget(parsed.data.id);
  if (!target) return { ok: false, message: 'That staff account was not found.' };
  if (target.id === admin.id) return { ok: false, message: 'You cannot deactivate your own account.' };
  if (!active && target.role === 'SUPER_ADMIN' && (await isLastActiveSuperAdmin(target.id))) {
    return { ok: false, message: 'There must always be at least one active Super Admin.' };
  }

  await db.user.update({ where: { id: target.id }, data: { isActive: active, sessionVersion: { increment: 1 } } });
  await audit(admin.id, active ? 'staff.activate' : 'staff.deactivate', 'User', target.id);
  revalidatePath('/admin/users');
  return { ok: true, message: active ? 'Account reactivated.' : 'Account deactivated and signed out.' };
}

export async function resetStaffPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireStaff('users.manage');
  const parsed = z.object({ id: idField, password: passwordField }).safeParse({ id: fd.get('id'), password: fd.get('password') });
  if (!parsed.success) return formErrors(parsed.error);
  const target = await staffTarget(parsed.data.id);
  if (!target) return { ok: false, message: 'That staff account was not found.' };

  await db.user.update({
    where: { id: target.id },
    // Their other devices are signed out; if it is my own account I stay signed in only until the next request.
    data: { passwordHash: await hashPassword(parsed.data.password), sessionVersion: { increment: 1 } },
  });
  await audit(admin.id, 'staff.password_reset', 'User', target.id);
  revalidatePath('/admin/users');
  return {
    ok: true,
    message: target.id === admin.id ? 'Password changed. Please sign in again.' : 'Password changed. Share it with them privately.',
  };
}
