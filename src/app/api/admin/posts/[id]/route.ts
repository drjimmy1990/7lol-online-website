import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/cms/auth";
import { deletePost, getPostByIdOrSlug, updatePost } from "@/lib/cms/repository";
import { postPatchSchema } from "@/lib/cms/validators";

function revalidatePostPaths(slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/guides");
  revalidatePath("/en/guides");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/guides/${slug}`);
    revalidatePath(`/en/guides/${slug}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  const post = await getPostByIdOrSlug(id, true);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json({ post });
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
    const parsed = postPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await getPostByIdOrSlug(id, true);
    const updated = await updatePost(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    revalidatePostPaths([existing?.slug ?? "", updated.slug]);
    return NextResponse.json({ post: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update post";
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
  const deleted = await deletePost(id);
  if (!deleted) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  revalidatePostPaths([deleted.slug]);
  return NextResponse.json({ ok: true, deletedSlug: deleted.slug });
}
