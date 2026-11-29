import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/cms/auth";
import { createSolution, listSolutions, upsertSolutionBySlug } from "@/lib/cms/repository";
import { solutionInputSchema } from "@/lib/cms/validators";

function revalidateSolutionPaths(slug: string) {
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/solutions");
  revalidatePath("/en/solutions");
  revalidatePath(`/solutions/${slug}`);
  revalidatePath(`/en/solutions/${slug}`);
  revalidatePath("/sitemap.xml");
}

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const items = await listSolutions({ includeDrafts: true });
  return NextResponse.json({ solutions: items });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const parsed = solutionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const created = await createSolution({
      ...parsed.data,
      coverImageUrl: parsed.data.coverImageUrl || null,
      previewUrl: parsed.data.previewUrl || null,
    });

    revalidateSolutionPaths(created.slug);
    return NextResponse.json({ solution: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create solution";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/**
 * Idempotent upsert by `slug` — ideal for automated portfolio updates.
 */
export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const parsed = solutionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { solution, created } = await upsertSolutionBySlug({
      ...parsed.data,
      coverImageUrl: parsed.data.coverImageUrl || null,
      previewUrl: parsed.data.previewUrl || null,
    });

    revalidateSolutionPaths(solution.slug);
    return NextResponse.json({ solution, created }, { status: created ? 201 : 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to upsert solution";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
