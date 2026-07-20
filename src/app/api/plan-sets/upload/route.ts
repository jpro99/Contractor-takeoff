import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { db } from "@/lib/db";

const formSchema = z.object({
  projectId: z.string().min(1),
  organizationId: z.string().min(1),
  setName: z.string().min(1).max(200),
  edition: z.coerce.number().int().min(1).optional().default(1),
});

const BUCKET = "plan-pdfs";

async function verifyOrgProject(userId: string, orgId: string, projectId: string) {
  const m = await db.organizationMember.findFirst({ where: { userId, organizationId: orgId } });
  if (!m) {
    return null;
  }
  return db.project.findFirst({ where: { id: projectId, organizationId: orgId } });
}

export async function POST(request: NextRequest) {
  let userId: string;
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    userId = process.env.DEV_BYPASS_USER_ID;
  } else {
    const { user } = await getUser();
    if (!user) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    userId = user.id;
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file required" }, { status: 400 });
  }
  if (file.type !== "application/pdf") {
    return NextResponse.json({ error: "PDF only" }, { status: 400 });
  }
  const parsed = formSchema.safeParse({
    projectId: String(form.get("projectId") ?? ""),
    organizationId: String(form.get("organizationId") ?? ""),
    setName: String(form.get("setName") ?? "Plans"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { projectId, organizationId, setName, edition } = parsed.data;
  const project = await verifyOrgProject(userId, organizationId, projectId);
  if (!project) {
    return NextResponse.json({ error: "project not found" }, { status: 404 });
  }

  const ab = await file.arrayBuffer();
  const u8 = new Uint8Array(ab);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({
    data: u8,
    useSystemFonts: true,
    disableFontFace: true,
  });
  const pdf = await task.promise;
  const pageCount = pdf.numPages;
  await pdf.cleanup();
  if (pageCount < 1) {
    return NextResponse.json({ error: "no pages" }, { status: 400 });
  }
  const buf = Buffer.from(ab);

  const supabase = await createServerSupabase();
  const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const key = `${organizationId}/${projectId}/${Date.now()}-${safe}`;

  const { error: up } = await supabase.storage.from(BUCKET).upload(key, buf, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (up) {
    return NextResponse.json(
      { error: `Storage upload failed: ${up.message}. Create bucket \`${BUCKET}\` in Supabase or check policies.` },
      { status: 500 },
    );
  }

  const set = await db.$transaction(async (tx) => {
    const planSet = await tx.planSet.create({
      data: {
        projectId,
        name: setName,
        edition,
        sourceObjectKey: key,
        sourceFileName: file.name,
        pageCount,
      },
    });
    for (let i = 0; i < pageCount; i += 1) {
      await tx.planSheet.create({
        data: {
          planSetId: planSet.id,
          pageIndex: i,
          name: `Page ${i + 1}`,
        },
      });
    }
    return planSet;
  });
  return NextResponse.json({ planSetId: set.id, pageCount, storageKey: key });
}
