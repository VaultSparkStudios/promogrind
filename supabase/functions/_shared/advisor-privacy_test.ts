import { assertEquals, assert } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { formatAdvisorProfile, redactAdvisorInput, sanitizeAdvisorContext, sanitizeChatPayload } from "./advisor-privacy.ts";

Deno.test("advisor privacy redacts identifiers without changing ordinary odds", () => {
  const redacted = redactAdvisorInput("jane@example.com has account ID ABC123456 and +120 odds");
  assertEquals(redacted.total, 2);
  assert(!redacted.text.includes("jane@example.com"));
  assert(!redacted.text.includes("ABC123456"));
  assert(redacted.text.includes("+120 odds"));
});

Deno.test("advisor profile context requires explicit consent", () => {
  const raw = { bankroll: 500, books: ["DraftKings", "FanDuel"], ignored: "secret" };
  assertEquals(sanitizeAdvisorContext(raw, false), undefined);
  assertEquals(sanitizeAdvisorContext(raw, true), { bankroll: 500, books: ["DraftKings", "FanDuel"] });
});

Deno.test("advisor profile context rejects out-of-bounds values", () => {
  assertEquals(sanitizeAdvisorContext({ bankroll: -1, books: ["<script>"] }, true), undefined);
  for (const value of [null, true, false, [], {}, " ", "12 dollars", "0x10"]) {
    assertEquals(sanitizeAdvisorContext({ bankroll: value, hitRate: value }, true), undefined);
  }
  const books = [false, 12, "FanDuel", " fanduel ", "555 123 4567", "Member A123456", "bet365"];
  assertEquals(sanitizeAdvisorContext({ bankroll: " 500.25 ", books }, true), {
    bankroll: 500.25, books: ["FanDuel", "bet365"],
  });
});

Deno.test("advisor receipts name exactly the profile fields appended to the prompt", () => {
  const context = { bankroll: 0, hitRate: 0, books: ["DraftKings"] };
  assertEquals(formatAdvisorProfile(sanitizeAdvisorContext(context, true)), {
    fields: ["bankroll", "books", "hitRate"], text: "\n\nUser profile: bankroll $0 | active books: DraftKings | hit rate 0%",
  });
  assertEquals(formatAdvisorProfile(sanitizeAdvisorContext(context, false)), { fields: [], text: "" });
  assertEquals(formatAdvisorProfile(sanitizeAdvisorContext({ bankroll: null, hitRate: false }, true)), { fields: [], text: "" });
});

Deno.test("chat privacy requires the versioned contract and re-redacts message history", () => {
  assertEquals(sanitizeChatPayload({ message: "hello" }), { ok: false, error: "Unsupported privacy contract" });
  const result = sanitizeChatPayload({
    privacyContractVersion: 1,
    personalizationConsent: false,
    message: "Email jane@example.com about account ID ABC123456",
    history: [{ role: "user", content: "Call +1 (212) 555-0198" }, { role: "tool", content: "drop" }],
    userContext: { bankroll: 500, books: ["DraftKings"] },
  });
  assert(result.ok);
  assert(!result.message.includes("jane@example.com"));
  assertEquals(result.history.length, 1);
  assert(!result.history[0].content.includes("555-0198"));
  assertEquals(result.userContext, undefined);
  assertEquals(result.receipt.redactionCount, 3);
});

Deno.test("chat privacy includes bounded profile fields only after consent", () => {
  const result = sanitizeChatPayload({
    privacyContractVersion: 1,
    personalizationConsent: true,
    message: "Compare this offer",
    history: [],
    userContext: { bankroll: 0, books: ["DraftKings"], hitRate: 0.7, topPromoType: "deposit_match", privateNote: "drop" },
  });
  assert(result.ok);
  assertEquals(result.userContext, { bankroll: 0, books: ["DraftKings"] });
  assertEquals(result.receipt.profileFields, ["bankroll", "books"]);
  assertEquals(result.profileText, "\n\nUser profile: bankroll $0 | active books: DraftKings");
});
