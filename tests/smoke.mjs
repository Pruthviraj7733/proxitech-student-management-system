import assert from "node:assert/strict";
const base =
  process.env.URL || "http://127.0.0.1:" + (process.env.HTTP_PORT || 80);
const password = process.env.DEMO_PASSWORD;
const stamp = Date.now(),
  email = "demo" + stamp + "@example.com";
const cookies = {};
async function call(user, path, body, status = 200) {
  const res = await fetch(base + "/api/" + path, {
    headers: {
      cookie: cookies[user] || "",
      "content-type": "application/json",
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.headers.has("set-cookie"))
    cookies[user] = res.headers.get("set-cookie").split(";")[0];
  const s = await res.text();
  assert.equal(
    res.status,
    status,
    user + " " + path + " " + res.status + " " + s.slice(0, 100),
  );
  return s && JSON.parse(s);
}
const login = (u) =>
  call(u, "login", {
    email: u.includes("@") ? u : u + "@proxitech.demo",
    password,
  });
const save = (user, kind, data, status) =>
  call(user, "save", { kind, name: "Lab " + stamp, ...data }, status);
const rows = async (user) => (await call(user, "data")).rows;
await call("anonymous", "data", null, 401);
for (const u of [
  "admin",
  "superadmin",
  "trainer",
  "student",
  "counsellor",
  "accountant",
  "operations",
  "placement",
  "hr",
]) {
  await login(u);
  assert.ok((await rows(u)).length);
}
console.log("9 logins, protected endpoint");
await call("anon", "enquire", { name: "Demo Applicant", email });
const lead = (await rows("counsellor")).find((r) => r.email === email);
await save("counsellor", "Enquiries", { ...lead, status: "Interested" });
const course = await save("admin", "Courses", { amount: 12000 });
const batch = await save("admin", "Batches", {
  link: course,
  email: "trainer@proxitech.demo",
});
const student = await save("counsellor", "Students", {
  email,
  link: lead.id,
  batch,
  amount: 12000,
  discount: 1000,
});
await save("admin", "Students", {
  id: student,
  batch,
  email,
  name: "Updated Demo",
});
await login(email);
const mine = await rows(email);
assert.ok(mine.some((r) => r.name === "Updated Demo"));
assert.ok(
  mine.some((r) => r.kind === "Fees" && r.amount - r.discount === 11000),
);
assert.ok(!mine.some((r) => r.student && r.student !== student));
assert.ok(
  !(await rows("student")).some(
    (r) => r.id === student || r.student === student,
  ),
);
await save(
  "student",
  "Payments",
  { student, amount: 10, token: crypto.randomUUID() },
  403,
);
await save(email, "Courses", { amount: 1 }, 403);
console.log("Enquiry, admission, allocation, student update, ownership");
await save("trainer", "Attendance", { student, status: "Present" });
assert.ok((await rows(email)).some((r) => r.kind === "Attendance"));
const payment = { student, amount: 1500, token: crypto.randomUUID() };
await save(email, "Payments", {
  ...payment,
  status: "Failed",
  token: crypto.randomUUID(),
});
await save(email, "Payments", payment);
await save(email, "Payments", payment, 409);
await save(
  email,
  "Payments",
  { ...payment, amount: 9501, token: crypto.randomUUID() },
  400,
);
await save(email, "Payments", { ...payment, amount: -1 }, 400);
await save("accountant", "Installments", { student, amount: 9500 });
await save("accountant", "Payments", {
  student,
  amount: 9500,
  token: crypto.randomUUID(),
});
await save("accountant", "Refunds", {
  student,
  amount: 500,
  token: crypto.randomUUID(),
});
assert.equal(
  (await rows(email)).filter(
    (x) => x.kind === "Payments" && x.status === "Confirmed",
  ).length,
  2,
);
console.log(
  "Attendance, payments, duplicates, invalid amounts, installments, refund",
);
const link = await save("trainer", "Assignments", { batch });
const submission = await save(email, "Submissions", {
  student,
  link,
  notes: "Solution",
});
await save("trainer", "Submissions", {
  id: submission,
  student,
  link,
  status: "Evaluated",
  notes: "Excellent",
});
const company = await save("placement", "Companies", {});
const job = await save("placement", "Jobs", { link: company });
await save("placement", "Interviews", {
  student,
  link: job,
  status: "Selected",
});
await save("placement", "Placements", {
  student,
  link: job,
  status: "Offered",
});
const final = await rows(email);
for (const value of ["Evaluated", "Offered", "Selected"])
  assert.ok(final.some((r) => r.status === value));
assert.ok(final.filter((r) => r.kind === "Notifications").length > 3);
const doc = await save(email, "Documents", { student });
const upload = await fetch(base + "/api/file/" + doc, {
  method: "POST",
  headers: { cookie: cookies[email], "X-Upload": "pdf" },
  body: "%PDF-1.4\n%%EOF",
});
assert.equal(upload.status, 200);
for (const u of [email, "student"]) {
  const res = await fetch(base + "/api/file/" + doc, {
    headers: { cookie: cookies[u] },
  });
  assert.equal(res.status, u === email ? 200 : 404);
}
console.log("Learning, placement, notifications, file ownership passed");
