import { Registration, Pending } from "./Accounts";
import { Syllabus } from "./Syllabus";
import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./style.css";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Cloud,
  Code2,
  Network,
  ShieldCheck,
  Layers,
  CheckCircle2,
  GraduationCap,
  LogIn,
  LockKeyhole,
} from "lucide-react";
import Portal from "./Portal";
export type Row = {
  id: number;
  kind: string;
  name: string;
  status: string;
  amount: number;
  discount: number;
  notes: string;
  email: string;
  student?: number;
  batch?: number;
  link?: number;
  date: string;
  attached?: boolean;
};
export async function api(path: string, data?: any) {
  const res = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : data instanceof File
        ? { method: "POST", headers: { "X-Upload": "pdf" }, body: data }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          },
  );
  const text = await res.text();
  if (!res.ok)
    throw Error(
      res.status === 401
        ? "Please check your login details or sign in again."
        : res.status === 403
          ? "Access denied"
          : text.startsWith('"')
            ? JSON.parse(text)
            : "Request failed (" + res.status + ")",
    );
  return text ? JSON.parse(text) : null;
}
export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
export function Logo() {
  return (
    <a href="/" className="logo">
      <svg
        viewBox="0 0 100 110"
        width="46"
        fill="none"
        stroke="#084A9E"
        strokeWidth="4.5"
      >
        <path d="M50 7V26L25 40 8 31M25 40V63M50 26L75 40 92 31M75 40V63M8 79L33 64V45L50 35 67 45V64L92 79M33 55L50 45 67 55M30 74L50 85 70 74M50 85V103" />
        {[
          [50, 7],
          [8, 31],
          [92, 31],
          [8, 79],
          [92, 79],
          [50, 103],
        ].map(([x, y]) => (
          <circle key={x + "-" + y} cx={x} cy={y} r="4" fill="#084A9E" />
        ))}
        <circle cx="50" cy="65" r="11" strokeWidth="1.5" />
        <g stroke="#EF292F" strokeWidth="1.3">
          <circle cx="50" cy="65" r="8" />
          <ellipse cx="50" cy="65" rx="3" ry="8" />
          <ellipse cx="50" cy="65" rx="8" ry="3" />
        </g>
      </svg>
      <span>
        <b>PROXI</b>TECH<small>IT SOLUTIONS</small>
      </span>
    </a>
  );
}
const base = import.meta.env.BASE_URL;
function Public() {
  const [courses, set] = state<Row[]>([]),
    [path, go] = state(location.hash.slice(1) || "Home"),
    [msg, say] = state(""),
    [open, toggle] = state(false);
  effect(() => {
    api("catalog")
      .then(set)
      .catch((e) => say(e.message));
    window.onhashchange = () => {
      go(location.hash.slice(1) || "Home");
      toggle(false);
      say("");
      scrollTo(0, 0);
    };
  }, []);
  const [page, id] = path.split("/"),
    course = courses.find((c) => c.id == +id);
  return (
    <div className="public">
      <header>
        <Logo />
        <button className="mobile" onClick={() => toggle(!open)}>
          <Menu />
        </button>
        <nav className={open ? "open" : ""}>
          {["Home", "About", "Courses", "Contact"].map((x) => (
            <a key={x} className={page === x ? "active" : ""} href={"#" + x}>
              {x}
            </a>
          ))}
          <a href="/portal/#signup">Sign up</a>
          <a href="/portal/">Student login</a>
          <a className="btn" href="/admin/">
            Staff login <LogIn size={17} />
          </a>
        </nav>
      </header>
      {page === "Home" && (
        <section className="hero">
          <div>
            <label className="eyebrow">
              <i /> PROXITECH IT SOLUTIONS
            </label>
            <h1>
              Build real skills.
              <br />
              <em>
                Launch your
                <br />
                tech career.
              </em>
            </h1>
            <p>
              Learn cloud, software and security through hands-on training,
              guided projects and practical labs.
            </p>
            <div className="flex flex-wrap gap-3">
              <a className="btn" href="#Courses">
                Explore courses <ArrowRight />
              </a>
              <a className="btn white" href="#Enquiry">
                Enquire now
              </a>
            </div>
          </div>
          <div className="art" aria-hidden>
            <div className="orbit" />
            <div className="stack">
              {[3, 2, 1].map((i) => (
                <div key={i} style={{ top: i * 51 }}>
                  {i === 1 && <Code2 size={114} strokeWidth={1.4} />}
                </div>
              ))}
            </div>
            <span>
              <Cloud /> Cloud
            </span>
            <span>
              <ShieldCheck /> Security
            </span>
            <span>
              <Network /> DevOps
            </span>
          </div>
        </section>
      )}
      {page === "About" && (
        <section>
          <h2>About Proxitech</h2>
          <p>
            Proxitech IT Solutions brings software development, infrastructure
            and cybersecurity together in one training institute. Choose a
            learning path, practise in labs and track your progress through the
            student portal.
          </p>
          <a href="#Enquiry" className="btn">
            Talk to admissions <ArrowRight />
          </a>
        </section>
      )}
      {["Home", "Courses", "About"].includes(page) && (
        <section>
          <label className="eyebrow">TRAINING PROGRAMMES</label>
          <h2>{course?.name || "Explore our courses"}</h2>
          {course ? (
            <>
              <Syllabus course={course} />
              <a href={"#Enquiry/" + id} className="btn">
                Enquire now · {rupees(course.amount)}
              </a>
            </>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {courses.map((c, i) => {
                const Icon = [Layers, Cloud, Code2, ShieldCheck, Network][
                  i % 5
                ];
                return (
                  <a
                    key={c.id}
                    className="card course"
                    href={"#Courses/" + c.id}
                  >
                    <Icon />
                    <h3>{c.name}</h3>
                    <p>{c.notes}</p>View syllabus <ArrowUpRight />
                  </a>
                );
              })}
            </div>
          )}
        </section>
      )}
      {["Contact", "Enquiry"].includes(page) && (
        <section className="center">
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                await api("enquire", {
                  name: f.get("name"),
                  email: f.get("email"),
                  notes: f.get("course") + " · " + f.get("message"),
                });
                say("Enquiry received. Thank you!");
              } catch (e) {
                say(e.message);
              }
            }}
          >
            <h2>
              {page === "Contact" ? "Contact admissions" : "Course enquiry"}
            </h2>
            {msg.startsWith("Enquiry") ? (
              <h3>
                <CheckCircle2 /> {msg}
              </h3>
            ) : (
              <>
                <label>
                  Full name
                  <input required name="name" />
                </label>
                <label>
                  Email
                  <input type="email" name="email" required />
                </label>
                <label>
                  Course
                  <select
                    name="course"
                    key={course?.name}
                    defaultValue={course?.name}
                  >
                    {courses.map((c) => (
                      <option key={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Message
                  <textarea name="message" />
                </label>
                <button className="btn">
                  Submit enquiry <ArrowRight />
                </button>
              </>
            )}
          </form>
        </section>
      )}
      {msg && !msg.startsWith("Enquiry") && <div role="alert">{msg}</div>}
      <footer>
        <Logo />
        <small>
          © {new Date().getFullYear()} Proxitech IT Solutions. All rights
          reserved.
        </small>
        <a href="#Contact">Contact us</a>
        <a href="/portal/">Student & staff portal →</a>
      </footer>
    </div>
  );
}
function Login() {
  const [hash, setHash] = state(location.hash);
  effect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const [data, set] = state(null),
    [error, say] = state(""),
    [loading, busy] = state(true);
  const refresh = () =>
    api("data")
      .then(set)
      .catch(() => set(null))
      .finally(() => busy(false));
  effect(() => {
    refresh();
  }, []);
  if (loading) return <div className="center">Loading workspace…</div>;
  const admin = base === "/admin/";
  if (data?.role === "Applicant")
    return <Pending data={data} refresh={refresh} />;
  if (!admin && !data && hash.startsWith("#signup")) return <Registration />;
  if (data && (!admin || ["Admin", "SuperAdmin"].includes(data.role)))
    return <Portal data={data} refresh={refresh} />;
  return (
    <div className="login">
      <section>
        <Logo />
        <div>
          <GraduationCap size={52} />
          <h1>
            {admin ? "Admin" : "Student & staff"}
            <br />
            portal
          </h1>
          <p>
            {admin
              ? "Manage admissions, courses and institute finances in one place."
              : "Access your schedule, activities and notifications."}
          </p>
        </div>
        <small>PROXITECH IT SOLUTIONS</small>
      </section>
      <main className="center">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            say("");
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            try {
              const role = await api("login", fields);
              if (admin && !["Admin", "SuperAdmin"].includes(role))
                location.href = "/portal/";
              else await refresh();
            } catch (e) {
              say(e.message);
            }
          }}
        >
          <LockKeyhole className="text-blue-700" />
          <h2>Welcome back</h2>
          <p>Sign in to your {admin ? "admin" : "institute"} account.</p>
          <label>
            Email or username
            <input
              autoComplete="username"
              type="text"
              name="email"
              required
              placeholder="Enter email or username"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              placeholder="Enter password"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="btn w-full">
            Sign in <ArrowRight />
          </button>
          {!admin && (
            <a
              href="/portal/#signup"
              onClick={(e) => {
                e.preventDefault();
                location.hash = "signup";
                location.reload();
              }}
            >
              New student? Sign up
            </a>
          )}
          <a href={admin ? "/portal/" : "/admin/"}>
            {admin ? "Student & staff" : "Admin"} login →
          </a>
        </form>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  base === "/" ? <Public /> : <Login />,
);
