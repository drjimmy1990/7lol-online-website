import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/cms/auth";
import { createPost, listPosts, upsertPostBySlug } from "@/lib/cms/repository";
import { postInputSchema } from "@/lib/cms/validators";

function revalidatePostPaths(slug: string) {
  revalidatePath("/");
  revalidatePath("/en");
  revalidatePath("/guides");
  revalidatePath("/en/guides");
  revalidatePath(`/guides/${slug}`);
  revalidatePath(`/en/guides/${slug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
}

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const items = await listPosts({ includeDrafts: true });
  return NextResponse.json({ posts: items });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const parsed = postInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const created = await createPost({
      ...parsed.data,
      coverImageUrl: parsed.data.coverImageUrl || null,
      videoUrl: parsed.data.videoUrl || null,
    });

    revalidatePostPaths(created.slug);
    return NextResponse.json({ post: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create post";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/**
 * Idempotent upsert by `slug` — ideal for n8n / Content Studio automation pipelines.
 */
export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const parsed = postInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { post, created } = await upsertPostBySlug({
      ...parsed.data,
      coverImageUrl: parsed.data.coverImageUrl || null,
      videoUrl: parsed.data.videoUrl || null,
    });

    revalidatePostPaths(post.slug);
    return NextResponse.json({ post, created }, { status: created ? 201 : 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to upsert post";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
