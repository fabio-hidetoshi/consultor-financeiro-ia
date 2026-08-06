import { NextRequest, NextResponse } from "next/server";
import { createConnectToken } from "@/lib/pluggy";
import { getUserFromRequest } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const accessToken = await createConnectToken();
    return NextResponse.json({ accessToken });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
