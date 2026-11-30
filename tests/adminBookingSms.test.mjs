import test from "node:test";
import assert from "node:assert/strict";
import { notifyAdminBookingSms } from "../app/lib/adminBookingSms.ts";

const env = {
  VERCEL_ENV: "production",
  IBOREN_ADMIN_SMS_ENABLED: "true",
  IBOREN_BREVO_API_KEY: "test-key-not-real",
  IBOREN_ADMIN_SMS_SENDER: "IBOREN",
  IBOREN_ADMIN_SMS_TO: "+46700000000"
};

function fakeDb(reservation = "reserved", options = {}) {
  const calls = [];
  return {
    calls,
    rpc(name, args) {
      calls.push(["rpc", name, args]);
      return { abortSignal: async () => ({ data: reservation, error: options.reserveError ?? null }) };
    },
    from(table) {
      return { update(value) { return { eq(column, reference) {
        calls.push(["status", table, value, column, reference]);
        return { abortSignal: async () => ({ error: options.updateError ?? null }) };
      } }; } };
    }
  };
}

async function setup(overrides, fn) {
  const prior = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  const oldFetch = globalThis.fetch;
  try {
    Object.assign(process.env, env, overrides);
    await fn();
  } finally {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    globalThis.fetch = oldFetch;
  }
}

const event = { kind: "public", id: "public-test", bookingNumber: "IB-TEST-001" };

test("preview and disabled flag never reserve or send", async () => {
  for (const overrides of [{ VERCEL_ENV: "preview" }, { IBOREN_ADMIN_SMS_ENABLED: "false" }]) {
    await setup(overrides, async () => {
      const db = fakeDb();
      let sends = 0;
      globalThis.fetch = async () => { sends++; throw new Error("unexpected send"); };
      await notifyAdminBookingSms({ ...event, supabase: db });
      assert.equal(db.calls.length, 0);
      assert.equal(sends, 0);
    });
  }
});

test("missing recipient or key never reserves", async () => {
  for (const overrides of [{ IBOREN_ADMIN_SMS_TO: "" }, { IBOREN_BREVO_API_KEY: "" }]) {
    await setup(overrides, async () => {
      const db = fakeDb();
      let sends = 0;
      globalThis.fetch = async () => { sends++; throw new Error("unexpected send"); };
      await notifyAdminBookingSms({ ...event, supabase: db });
      assert.equal(db.calls.length, 0);
      assert.equal(sends, 0);
    });
  }
});

test("successful reservation sends only to configured admin and records acceptance", async () => {
  await setup({}, async () => {
    const db = fakeDb();
    let sends = 0;
    globalThis.fetch = async (url, init) => {
      sends++;
      assert.equal(url, "https://api.brevo.com/v3/transactionalSMS/sms");
      const body = JSON.parse(init.body);
      assert.equal(body.recipient, env.IBOREN_ADMIN_SMS_TO);
      assert.equal(body.sender, "IBOREN");
      assert.equal(body.type, "transactional");
      assert.match(body.content, /IB-TEST-001/);
      return new Response("{}", { status: 201 });
    };
    await notifyAdminBookingSms({ ...event, supabase: db });
    assert.equal(sends, 1);
    assert.deepEqual(db.calls[0], ["rpc", "reserve_iboren_admin_sms", { p_reference: "public:public-test" }]);
    assert.deepEqual(db.calls[1][2], { status: "accepted" });
  });
});

test("duplicate, quota or store failure skips SMS without failing booking", async () => {
  for (const db of [fakeDb("duplicate"), fakeDb("limited"), fakeDb(null, { reserveError: {} })]) {
    await setup({}, async () => {
      let sends = 0;
      globalThis.fetch = async () => { sends++; throw new Error("unexpected send"); };
      await notifyAdminBookingSms({ ...event, supabase: db });
      assert.equal(sends, 0);
      assert.equal(db.calls.length, 1);
    });
  }
});

test("provider rejection and ambiguous timeout do not throw or retry", async () => {
  for (const [fn, expected] of [
    [async () => new Response("{}", { status: 429 }), "failed"],
    [async () => { throw new Error("timeout"); }, "unknown"]
  ]) {
    await setup({}, async () => {
      const db = fakeDb();
      let sends = 0;
      globalThis.fetch = async (...args) => { sends++; return fn(...args); };
      await notifyAdminBookingSms({ ...event, supabase: db });
      assert.equal(sends, 1);
      assert.deepEqual(db.calls[1][2], { status: expected });
    });
  }
});
