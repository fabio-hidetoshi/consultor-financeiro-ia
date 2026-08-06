import { NextRequest, NextResponse } from "next/server";
import { fetchAccounts, fetchTransactions } from "@/lib/pluggy";
import { supabaseServer } from "@/lib/supabase-server";
import { getUserFromRequest } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { itemId } = (await req.json()) as { itemId?: string };
  if (!itemId) {
    return NextResponse.json({ error: "itemId is required" }, { status: 400 });
  }

  try {
    const pluggyAccounts = await fetchAccounts(itemId);

    const { data: upsertedAccounts, error: accountsError } = await supabaseServer
      .from("accounts")
      .upsert(
        pluggyAccounts.map((a) => ({
          user_id: user.id,
          pluggy_account_id: a.id,
          pluggy_item_id: itemId,
          name: a.name,
          type: a.type,
          balance: a.balance,
          currency_code: a.currencyCode,
        })),
        { onConflict: "user_id,pluggy_account_id" },
      )
      .select("id, pluggy_account_id");

    if (accountsError) throw accountsError;

    const accountIdByPluggyId = new Map(
      upsertedAccounts!.map((a) => [a.pluggy_account_id, a.id]),
    );

    let transactionCount = 0;
    for (const pluggyAccount of pluggyAccounts) {
      const accountId = accountIdByPluggyId.get(pluggyAccount.id);
      if (!accountId) continue;

      const transactions = await fetchTransactions(pluggyAccount.id);
      if (transactions.length === 0) continue;

      const { error: txError } = await supabaseServer.from("transactions").upsert(
        transactions.map((t) => ({
          user_id: user.id,
          account_id: accountId,
          pluggy_transaction_id: t.id,
          description: t.description,
          amount: t.amount,
          category: t.category,
          date: t.date.slice(0, 10),
        })),
        { onConflict: "user_id,pluggy_transaction_id" },
      );

      if (txError) throw txError;
      transactionCount += transactions.length;
    }

    return NextResponse.json({
      accounts: pluggyAccounts.length,
      transactions: transactionCount,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
