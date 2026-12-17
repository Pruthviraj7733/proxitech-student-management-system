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
const catalog = await call("anon", "catalog");
const modules = await call("anon", "syllabus");
for (const title of [
  "DevOps Engineering",
  "AWS Cloud Computing",
  "Networking",
  "Cyber Security",
  "Java Full Stack",
])
  assert.ok(
    modules.filter((m) => m.link === catalog.find((c) => c.name === title)?.id)
      .length >= 7,
  );
const username = "applicant" + stamp,
  initial = crypto.randomUUID();
const form = {
  username,
  email,
  password: initial,
  confirmPassword: initial,
  name: "Maya Rao",
  course: catalog[0].id,
};
await call("anon", "signup", { ...form, role: "Admin" }, 400);
await call("anon", "signup", { ...form, confirmPassword: "mismatch" }, 400);
await call("anon", "signup", form);
await call("anon", "signup", form, 409);
await call("anon", "profile", { details: {} }, 401);
await call("user", "login", { email: username, password: initial });
await call("second", "login", { email, password: initial });
assert.deepEqual((await call("user", "data")).rows, []);
await call("user", "staff", { ...form, role: "HR" }, 403);
await call("user", "profile", { details: { "Employee ID": "ED" } }, 400);
await call(
  "user",
  "profile",
  { details: { City: "Mumbai" }, photo: "invalid" },
  400,
);
const score = await call("user", "profile", { details: { City: "Mumbai" } });
assert.ok(score > 0 && score < 100);
assert.equal((await call("user", "data")).percent, score);
const replacement = crypto.randomUUID();
const change = {
  currentPassword: initial,
  password: replacement,
  confirmPassword: replacement,
};
await call("user", "password", { ...change, currentPassword: "invalid" }, 400);
await call("user", "password", change);
await call("second", "data", null, 401);
await call("user", "login", { email, password: initial }, 401);
await call("user", "login", { email, password: replacement });
await call("admin", "login", { email: "admin@proxitech.demo", password });
const trainer = {
  ...form,
  username: "mentor" + stamp,
  email: "mentor" + stamp + "@example.com",
  role: "Trainer",
  name: "Anil Shah",
};
await call("admin", "staff", { ...trainer, role: "Admin" }, 400);
await call("admin", "staff", trainer);
await call("trainer", "login", { email: trainer.username, password: initial });
assert.ok(
  (await call("trainer", "data")).fields.some((f) => f.section === "Teaching"),
);
await call("trainer", "profile", {
  details: { "Employee ID": "PT" + stamp, "Primary technology": "Java" },
});
assert.ok(!(await call("trainer", "data")).users);
console.log(
  "Passed profile, session revocation, public signup, staff provisioning and published curriculum checks",
);
