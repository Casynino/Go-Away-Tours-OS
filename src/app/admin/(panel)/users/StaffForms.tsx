'use client';

import { FormMessage, SubmitButton, TextField, useFormAction } from '@/components/ui/form';
import { changeStaffRole, createStaff, resetStaffPassword, setStaffActive } from './actions';

type RoleOption = { value: string; label: string; summary: string };

function RoleSelect({ id, roles, defaultValue }: { id: string; roles: RoleOption[]; defaultValue?: string }) {
  return (
    <select id={id} name="role" defaultValue={defaultValue} className="field">
      {roles.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

export function AddStaffForm({ roles }: { roles: RoleOption[] }) {
  const { state, onSubmit, pending } = useFormAction(createStaff);
  return (
    // The key clears the form after a successful save.
    <form onSubmit={onSubmit} key={state.ok ? state.message : 'form'} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" name="name" required autoComplete="off" error={state.errors?.name} />
        <TextField label="Email" name="email" type="email" required autoComplete="off" error={state.errors?.email} />
        <div>
          <label htmlFor="new-role" className="mb-1.5 block text-sm font-medium text-sand">
            Role
          </label>
          <RoleSelect id="new-role" roles={roles} defaultValue="BOOKING_STAFF" />
        </div>
        <TextField label="Temporary password" name="password" type="text" required autoComplete="off" hint="At least 10 characters." error={state.errors?.password} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending}>Add staff member</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function ManageStaff({ id, role, isActive, isSelf, roles }: { id: string; role: string; isActive: boolean; isSelf: boolean; roles: RoleOption[] }) {
  const roleForm = useFormAction(changeStaffRole);
  const activeForm = useFormAction(setStaffActive);
  const pwForm = useFormAction(resetStaffPassword);

  return (
    <div className="grid gap-5 border-t hairline pt-4 md:grid-cols-3">
      {!isSelf && (
        <form onSubmit={roleForm.onSubmit} className="space-y-2.5">
          <input type="hidden" name="id" value={id} />
          <label htmlFor={`role-${id}`} className="block text-sm font-medium text-sand">
            Role
          </label>
          <RoleSelect id={`role-${id}`} roles={roles} defaultValue={role} />
          <SubmitButton variant="secondary" size="sm" pending={roleForm.pending}>
            Change role
          </SubmitButton>
          <FormMessage state={roleForm.state} />
        </form>
      )}

      <form onSubmit={pwForm.onSubmit} key={pwForm.state.ok ? pwForm.state.message : 'pw'} className="space-y-2.5">
        <input type="hidden" name="id" value={id} />
        <TextField label="New password" name="password" id={`pw-${id}`} type="text" autoComplete="off" error={pwForm.state.errors?.password} />
        <SubmitButton variant="secondary" size="sm" pending={pwForm.pending}>
          Set password
        </SubmitButton>
        <FormMessage state={pwForm.state} />
      </form>

      {!isSelf && (
        <form onSubmit={activeForm.onSubmit} className="space-y-2.5">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="active" value={isActive ? 'false' : 'true'} />
          <p className="text-sm font-medium text-sand">Access</p>
          <p className="text-sm text-mist">{isActive ? 'Deactivating signs them out and blocks sign-in. Their records are kept.' : 'This account cannot sign in.'}</p>
          <SubmitButton variant={isActive ? 'danger' : 'secondary'} size="sm" pending={activeForm.pending}>
            {isActive ? 'Deactivate account' : 'Reactivate account'}
          </SubmitButton>
          <FormMessage state={activeForm.state} />
        </form>
      )}
    </div>
  );
}
