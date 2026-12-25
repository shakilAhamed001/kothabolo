import { Suspense } from "react";
import { Loading } from "./ui/state";

type Props = { title: string; about?: string; form: React.ReactNode; children?: React.ReactNode };

/** The frame around the login, registration and password forms. */
export function AccountPage({ title, about, form, children }: Props) {
  return (
    <>
      <h1 className="text-4xl">{title}</h1>
      {about && <p className="mt-2 text-muted">{about}</p>}
      <div className="mt-6">
        <Suspense fallback={<Loading />}>{form}</Suspense>
      </div>
      <div className="mt-6 space-y-1 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:font-semibold [&_a]:text-link [&_a]:underline">
        {children}
      </div>
    </>
  );
}
