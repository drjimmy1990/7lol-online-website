import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteSolution, getSolutionByIdOrSlug, updateSolution } from "@/lib/cms/repository";
import { solutionPatchSchema } from "@/lib/cms/validators";

function revalidateSolutionPaths(slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/solutions");
  revalidatePath("/en/solutions");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/solutions/${slug}`);
    revalidatePath(`/en/solutions/${slug}`);
  }
  revalidatePath("/sitemap.xml");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  const solution = await getSolutionByIdOrSlug(id, true);
  if (!solution) {
    return NextResponse.json({ error: "Solution not found" }, { status: 404 });
  }
  return NextResponse.json({ solution });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = solutionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await getSolutionByIdOrSlug(id, true);
    const updated = await updateSolution(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Solution not found" }, { status: 404 });
    }

    revalidateSolutionPaths([existing?.slug ?? "", updated.slug]);
    return NextResponse.json({ solution: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update solution";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  const deleted = await deleteSolution(id);
  if (!deleted) {
    return NextResponse.json({ error: "Solution not found" }, { status: 404 });
  }

  revalidateSolutionPaths([deleted.slug]);
  return NextResponse.json({ ok: true, deletedSlug: deleted.slug });
}
