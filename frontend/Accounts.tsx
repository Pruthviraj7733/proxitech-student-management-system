import React, { useEffect, useState } from "react";
import { KeyRound, UserPlus, X } from "lucide-react";
import { api, Logo, Row } from "./main";

function PasswordFields() {
  return (
    <>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          placeholder="12–128 characters"
        />
      </label>
      <label>
        Confirm password
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          placeholder="Repeat password"
        />
      </label>
    </>
  );
}
export function Registration({
  close,
  refresh,
  superAdmin,
}: {
  superAdmin?: boolean;
  close?: () => void;
  refresh?: () => void;
}) {
  const staff = !!close;
  const [courses, set] = useState<Row[]>([]),
    [error, warn] = useState(""),
    [done, finish] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (!staff)
      api("catalog")
        .then(set)
        .catch((e) => warn(e.message));
  }, []);
  return (
    <div className={staff ? "overlay" : "signup center"}>
      <form
        className="card register"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          warn("");
          if (f.password !== f.confirmPassword)
            return warn("Passwords do not match.");
          wait(true);
          try {
            await api(
              staff ? "staff" : "signup",
              staff ? f : { ...f, course: Number(f.course) },
            );
            finish(true);
            refresh?.();
          } catch (e) {
            warn(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        <div className="between">
          <Logo />
          {staff && (
            <button type="button" onClick={close} aria-label="Close">
              <X />
            </button>
          )}
        </div>
        {done ? (
          <>
            <h2>{staff ? "Staff login created" : "Application received"}</h2>
            <p>
              {staff
                ? "Share the login privately. Ask the user to change their password after signing in."
                : "Sign in to complete your profile and check your application. Your login stays the same after admission."}
            </p>
            {staff ? (
              <button type="button" onClick={close}>
                Done
              </button>
            ) : (
              <a
                className="btn"
                href="/portal/"
                onClick={(e) => {
                  e.preventDefault();
                  location.hash = "";
                  location.reload();
                }}
              >
                Sign in
              </a>
            )}
          </>
        ) : (
          <>
            <h2>
              {staff ? "Create staff login" : "Create your student account"}
            </h2>
            <div className="fields">
              <label>
                Full name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                />
              </label>
              <label>
                Username
                <input
                  required
                  name="username"
                  autoComplete="username"
                  pattern="[a-zA-Z][a-zA-Z0-9_.\-]{2,31}"
                  title="Start with a letter. Use 3–32 letters, digits, dots, hyphens or underscores."
                  placeholder="e.g. kavya.rao"
                />
              </label>
              <label>
                Email address
                <input required name="email" type="email" maxLength={180} />
              </label>
              {staff ? (
                <label>
                  Department / role
                  <select name="role">
                    {[
                      "Trainer",
                      "Accountant",
                      "Counsellor",
                      "HR",
                      "Placement",
                      "Operations",
                      ...(superAdmin ? ["Admin"] : []),
                    ].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label>
                  Course of interest
                  <select
                    name="course"
                    defaultValue={location.hash.split("/")[1] || ""}
                    key={courses.length}
                    required
                  >
                    <option value="">Select a course</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <PasswordFields />
            </div>
            {error && <div role="alert">{error}</div>}
            <button className="btn" disabled={busy}>
              <UserPlus />
              {staff ? "Create staff account" : "Sign up"}
            </button>
            {!staff && (
              <a
                href="/portal/"
                onClick={(e) => {
                  e.preventDefault();
                  location.hash = "";
                  location.reload();
                }}
              >
                Already registered? Sign in
              </a>
            )}
          </>
        )}
      </form>
    </div>
  );
}

export function Portrait({ data }) {
  return data.photo ? (
    <img
      className="avatar"
      alt="Profile"
      src={"data:image/jpeg;base64," + data.photo}
    />
  ) : (
    <strong className="avatar">{data.email[0].toUpperCase()}</strong>
  );
}
export function Completion({ data, refresh, compact = false }) {
  const [open, toggle] = useState(false),
    [error, warn] = useState(""),
    [photo, pick] = useState(data.photo),
    [busy, wait] = useState(false),
    [message, say] = useState("");
  const [values, set] = useState<Record<string, string>>({});
  const fields: any[] = data.fields;
  const sections = Array.from(new Set(fields.map((f) => f.section)));
  const required = fields.filter((f) => !f.optional);
  const count =
    required.filter((f) => values[f.label]?.trim()).length + (photo ? 1 : 0);
  const percent = Math.floor((count * 100) / (required.length + 1));
  function start() {
    const person = data.rows.find(
      (r) =>
        r.id === data.student ||
        (["Trainers", "Staff"].includes(r.kind) && r.email === data.email),
    );
    set({
      "Full name": person?.name || data.application?.name || "",
      ...JSON.parse(data.profile || "{}"),
    });
    pick(data.photo);
    warn("");
    say("");
    toggle(true);
  }
  async function upload(file: File) {
    if (!file) return;
    wait(true);
    warn("");
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5000000
      )
        throw Error("Select a JPEG, PNG or WebP up to 5 MB.");
      const bitmap = await createImageBitmap(file);
      const side = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 320;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 320, 320);
      ctx.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        320,
        320,
      );
      bitmap.close();
      pick(canvas.toDataURL("image/jpeg", 0.86).split(",")[1]);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const label =
    data.percent === 100 ? "Profile complete" : "Complete your profile";
  return (
    <>
      {compact ? (
        <button onClick={start}>My details · {data.percent}%</button>
      ) : (
        <div className="card completion">
          <Portrait data={data} />
          <div className="grow">
            <b>
              {label} · {data.percent}%
            </b>
            <progress max="100" value={data.percent} />
            {message && <small role="status">{message}</small>}
          </div>
          <button className="btn white" onClick={start}>
            {data.percent === 100 ? "Edit profile" : "Complete profile"}
          </button>
        </div>
      )}
      {open && (
        <div className="overlay">
          <form
            className="card register"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              warn("");
              try {
                const score = await api("profile", { details: values, photo });
                await refresh();
                toggle(false);
                say(
                  score === 100
                    ? "All required details saved."
                    : "Progress saved. Continue anytime.",
                );
              } catch (e) {
                warn(e.message);
              } finally {
                wait(false);
              }
            }}
          >
            <div className="between">
              <h3>
                {data.role === "Applicant" ? "Student" : data.role} profile ·{" "}
                {percent}%
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => toggle(false)}
              >
                <X />
              </button>
            </div>
            <progress max={100} value={percent} />
            <small>
              Save at any stage. Add your photo and complete all required fields
              to reach 100%. Optional fields do not affect your score.
            </small>
            <div className="photo">
              <Portrait data={{ ...data, photo }} />
              <label>
                Profile photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => upload(e.target.files[0])}
                />
              </label>
              {photo && (
                <button type="button" onClick={() => pick(null)}>
                  Remove
                </button>
              )}
            </div>
            {sections.map((label) => (
              <div key={label} className="fields">
                <h3 className="wide">{label}</h3>
                {fields
                  .filter((f) => f.section === label)
                  .map((f) => {
                    const props = {
                      name: f.label,
                      value: values[f.label] || "",
                      onChange: (e) =>
                        set({ ...values, [f.label]: e.target.value }),
                    };
                    return (
                      <label key={f.label}>
                        {f.label}
                        {f.optional ? " (optional)" : ""}
                        {f.options ? (
                          <select {...props}>
                            <option value="">Choose…</option>
                            {f.options.map((o) => (
                              <option key={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            {...props}
                            type={f.type}
                            maxLength={180}
                            pattern={
                              f.type === "tel" ? "[+]?[0-9]{7,15}" : undefined
                            }
                            title={
                              f.type === "tel"
                                ? "Enter 7–15 digits, optionally starting with +"
                                : undefined
                            }
                            min={
                              f.type === "number"
                                ? f.label === "Graduation year"
                                  ? 1900
                                  : 0
                                : undefined
                            }
                            max={
                              f.type === "number"
                                ? f.label === "Graduation year"
                                  ? new Date().getFullYear() + 10
                                  : 80
                                : f.label === "Date of birth"
                                  ? new Date(Date.now() - 86400000)
                                      .toISOString()
                                      .slice(0, 10)
                                  : undefined
                            }
                          />
                        )}
                      </label>
                    );
                  })}
              </div>
            ))}
            <div className="savebar">
              {error && <div role="alert">{error}</div>}
              <div className="between">
                <b>{percent}% complete</b>
                <button disabled={busy} className="btn">
                  Save profile
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
export function PasswordButton() {
  const [open, toggle] = useState(false),
    [error, warn] = useState(""),
    [done, finish] = useState(false);
  return (
    <>
      <button
        onClick={() => {
          toggle(true);
          warn("");
        }}
      >
        <KeyRound /> Change password
      </button>
      {open && (
        <div className="overlay">
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              try {
                await api("password", f);
                finish(true);
              } catch (e) {
                warn(e.message);
              }
            }}
          >
            {done ? (
              <>
                <h3>Password changed</h3>
                <p>All sessions have ended. Sign in with your new password.</p>
                <a
                  className="btn"
                  href={import.meta.env.BASE_URL}
                  onClick={(e) => {
                    e.preventDefault();
                    location.reload();
                  }}
                >
                  Sign in again
                </a>
              </>
            ) : (
              <>
                <div className="between">
                  <h3>Change password</h3>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => toggle(false)}
                  >
                    <X />
                  </button>
                </div>
                <label>
                  Current password
                  <input
                    required
                    name="currentPassword"
                    autoComplete="current-password"
                    type="password"
                  />
                </label>
                <PasswordFields />
                {error && <div role="alert">{error}</div>}
                <button className="btn">Update password</button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
export function Pending({ data, refresh }) {
  return (
    <div className="center pending">
      <div className="card grid gap-5">
        <Logo />
        <h2>Welcome, {data.application?.name}</h2>
        <h3>Application · {data.application?.status}</h3>
        <span>
          {data.email} · {data.username}
        </span>
        <p>
          Admissions will review your application. Sign in again after approval
          to see your course and batch.
        </p>
        <Completion data={data} refresh={refresh} />
        <PasswordButton />
        <button
          onClick={async () => {
            await api("logout", {});
            location.reload();
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function Profile({ value }) {
  if (!value) return null;
  return (
    <details className="personal">
      <summary>Registration details</summary>
      <dl>
        {Object.entries(JSON.parse(value)).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
