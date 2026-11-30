import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/lib/prisma";
import { consumeReservation, EntitlementLedgerError, getEntitlementReconciliation, reserveEntitlement } from "../src/lib/entitlements";
import { getDashboardSidebarPlan } from "../src/lib/dashboard";

async function main() {
  assert.equal(process.env.JOBREADY_ALLOW_DB_TESTS, "true");
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(new URL(process.env.DATABASE_URL!).hostname));
  const userId = randomUUID();
  const normalId = randomUUID();
  await prisma.user.createMany({data:[{id:userId,isTestAccount:true},{id:normalId}]});
  const request = (id: string, units: number, key = randomUUID()) => ({
    userId:id,productAction:"credit" as const,units,idempotencyKey:key,expiresAt:new Date(Date.now()+900000),
  });
  try {
    const plan = await getDashboardSidebarPlan(userId, {prisma});
    assert.equal(plan.name,"Test account");
    assert.equal(plan.hasUnlimitedCredits,true);
    assert.equal(plan.creditBalance,0);
    const requests = [30,120,10].map(units=>request(userId,units));
    const reservations = await Promise.all(requests.map(input=>reserveEntitlement(input)));
    for (const [index,reservation] of reservations.entries()) {
      assert.equal(reservation.created,true);
      assert.equal(reservation.reconciliation.balance,0);
      const retry = await reserveEntitlement(requests[index]);
      assert.equal(retry.created,false);
      assert.equal(retry.entry.id,reservation.entry.id);
      await consumeReservation({userId,productAction:"credit",relatedEntryId:reservation.entry.id,idempotencyKey:randomUUID()});
    }
    assert.equal(await prisma.creditLedgerEntry.count({where:{userId,action:"grant"}}),3,
      "Retries must not duplicate test funding.");
    const balance = await getEntitlementReconciliation({userId,productAction:"credit"});
    assert.equal(balance.balance,0);
    assert.equal(balance.totals.granted,160);
    assert.equal(balance.totals.consumed,160);
    await assert.rejects(()=>reserveEntitlement(request(normalId,30)),
      error=>error instanceof EntitlementLedgerError && error.code==="insufficient_balance");
    assert.equal((await getDashboardSidebarPlan(normalId,{prisma})).hasUnlimitedCredits,false);
    await prisma.user.update({where:{id:userId},data:{isTestAccount:false}});
    await assert.rejects(()=>reserveEntitlement(request(userId,30)),
      error=>error instanceof EntitlementLedgerError && error.code==="insufficient_balance");
    console.log("Unlimited test credits passed: repeated and concurrent reservations, consumption, retry safety, normal-account isolation, display, and revocation.");
  } finally {
    await prisma.user.deleteMany({where:{id:{in:[userId,normalId]}}});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>prisma.$disconnect());
