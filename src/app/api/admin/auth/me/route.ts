import { NextResponse } from "next/server";
import { isAdminAuthenticated, isUsingDefaultDevPassword } from "@/lib/cms/auth";
import { getActiveStorageDriver } from "@/lib/cms/repository";

export async function GET(request: Request) {
  const authenticated = await isAdminAuthenticated(request);
  // Nothing about the setup for visitors who aren't signed in.
  if (!authenticated) return NextResponse.json({ authenticated: false });
  return NextResponse.json({
    authenticated,
    storageDriver: getActiveStorageDriver(),
    usingDefaultPassword: isUsingDefaultDevPassword(),
  });
}
