import { NextResponse } from "next/server";
import { isAdminAuthenticated, isUsingDefaultDevPassword } from "@/lib/cms/auth";
import { getActiveStorageDriver } from "@/lib/cms/repository";

export async function GET(request: Request) {
  const authenticated = await isAdminAuthenticated(request);
  return NextResponse.json({
    authenticated,
    storageDriver: getActiveStorageDriver(),
    usingDefaultPassword: isUsingDefaultDevPassword(),
  });
}
