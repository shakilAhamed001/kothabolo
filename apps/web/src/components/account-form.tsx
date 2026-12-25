import { available } from "@/lib/availability";
import { Button } from "./ui/button";
import { Field } from "./ui/field";
import { Notice } from "./ui/notice";

const fields = {
  name: { label: "Your name", autoComplete: "name", type: "text" },
  email: { label: "Email", autoComplete: "email", type: "email" },
  password: { label: "Password", autoComplete: "current-password", type: "password" },
  newPassword: {
    label: "Password",
    autoComplete: "new-password",
    type: "password",
    minLength: 8,
    hint: "At least 8 characters",
  },
};

type Props = {
  title: string;
  about?: string;
  ask: (keyof typeof fields)[];
  action: string;
  children: React.ReactNode;
};

/** The login, registration and password screens. Phase 3 connects them to Supabase. */
export function AccountForm({ title, about, ask, action, children }: Props) {
  const closed = !available.accounts;
  return (
    <>
      <h1 className="text-4xl">{title}</h1>
      {about && <p className="mt-2 text-muted">{about}</p>}
      <form className="mt-6">
        <fieldset disabled={closed} className="space-y-5">
          {closed && (
            <Notice>Accounts are not open yet. You can still look around and choose a topic.</Notice>
          )}
          {ask.map((id) => (
            <Field key={id} name={id} required {...fields[id]} />
          ))}
          <Button type="submit" className="w-full">
            {action}
          </Button>
        </fieldset>
      </form>
      <div className="mt-6 space-y-1 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:font-semibold [&_a]:text-primary [&_a]:underline">
        {children}
      </div>
    </>
  );
}
