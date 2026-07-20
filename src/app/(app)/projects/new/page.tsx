import Link from "next/link";
import { getAppContext } from "@/lib/app/get-app-context";
import { CreateProjectForm } from "../ui/create-project-form";

export default async function NewProjectPage() {
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  return (
    <div className="max-w-md space-y-4">
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">New project</h1>
        <p className="text-muted-foreground text-xs">Name the job; you can add address and plan sets next.</p>
      </div>
      <CreateProjectForm orgId={ctx.orgId} />
      <p className="text-center text-xs">
        <Link href="/projects" className="text-muted-foreground hover:underline">
          Cancel
        </Link>
      </p>
    </div>
  );
}
