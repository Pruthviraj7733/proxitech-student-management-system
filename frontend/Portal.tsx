import {
  Registration,
  PasswordButton,
  Profile,
  Completion,
  Portrait,
} from "./Accounts";
import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarDays,
  Wallet,
  BriefcaseBusiness,
  GraduationCap,
  Bell,
  Settings,
  Layers,
  ClipboardCheck,
  MessageCircle,
  Menu,
  ChevronRight,
  LogOut,
  ArrowUpRight,
  Search,
  Plus,
  X,
  ArrowDownUp,
  ChevronLeft,
  ChevronDown,
  Printer,
  Pencil,
  Trash2,
  IndianRupee,
  FileText,
  School,
  ContactRound,
} from "lucide-react";
import {
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api, Logo, Row, rupees } from "./main";
const groups = [
  ["Overview", "Dashboard", "Reports"],
  ["Admissions", "Enquiries", "Students", "Admissions"],
  [
    "Academics",
    "Courses",
    "Syllabus",
    "Batches",
    "Timetable",
    "Attendance",
    "Materials",
    "Assignments",
    "Submissions",
    "Assessments",
    "Certificates",
  ],
  [
    "Finance",
    "Fees",
    "Installments",
    "Payments",
    "Receipts",
    "Refunds",
    "Reconciliation",
    "Expenses",
  ],
  ["Careers", "Placements", "Companies", "Jobs", "Interviews"],
  ["People", "Trainers", "Staff", "StaffAttendance", "Leave", "Tasks"],
  [
    "Workspace",
    "Notifications",
    "Support",
    "Documents",
    "Users",
    "Permissions",
    "Audit",
    "Settings",
  ],
];
const icons = {
  Dashboard: LayoutDashboard,
  Students: Users,
  Enquiries: MessageCircle,
  Admissions: GraduationCap,
  Courses: BookOpen,
  Batches: Layers,
  Attendance: ClipboardCheck,
  Timetable: CalendarDays,
  Fees: Wallet,
  Payments: IndianRupee,
  Placements: BriefcaseBusiness,
  Notifications: Bell,
  Settings,
  Trainers: ContactRound,
};
const titles = {
  Fees: "Fee accounts",
  Payments: "Transactions",
  Materials: "Learning materials",
  StaffAttendance: "Staff attendance",
  Users: "Users & roles",
  Audit: "Audit log",
  Jobs: "Job openings",
  Syllabus: "Course syllabus",
  Leave: "Leave requests",
  Settings: "Institute settings",
};
const links = {
  Batches: "Courses",
  Syllabus: "Courses",
  Submissions: "Assignments",
  Jobs: "Companies",
  Interviews: "Jobs",
  Placements: "Jobs",
};
const owned =
  "Attendance Fees Installments Payments Refunds Submissions Assessments Placements Interviews Notifications Documents Certificates Support".split(
    " ",
  );
const money = "Fees Installments Payments Refunds Expenses Courses".split(" ");
const statuses = {
  Courses: ["Active", "Draft"],
  Syllabus: ["Published", "Draft"],
  Attendance: ["Present", "Absent", "Late", "Excused"],
  Enquiries: ["New", "Contacted", "Follow-up", "Interested", "Closed"],
  Placements: ["Eligible", "Shortlisted", "Offered", "Joined", "Rejected"],
  Interviews: ["Scheduled", "Selected", "Rejected"],
  Submissions: ["Submitted", "Evaluated"],
  Support: ["Open", "In progress", "Resolved"],
  Leave: ["Requested", "Approved", "Declined"],
  Students: ["Active", "Completed"],
  Tasks: ["Open", "Done"],
};
const colors = ["#1464d6", "#14b8a6", "#865ae7", "#f7ad36", "#f36d76"];
const today = () => new Date().toISOString().slice(0, 10);
function uuid() {
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (
      +c ^
      (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))
    ).toString(16),
  );
}
export default function Portal({ data, refresh }) {
  const { role, student, email, menu, write, users } = data,
    rows: Row[] = data.rows;
  const list = (k: string) => rows.filter((r) => r.kind === k),
    get = (id: number) => rows.find((x) => x.id === id),
    name = (id: number) => get(id)?.name || "—";
  const mine = role === "Student",
    admin = !!users;
  const allowed = [
    ...menu,
    "Dashboard",
    "Reports",
    ...(users ? ["Users", "Permissions"] : []),
    ...(menu.includes("Payments") ? ["Reconciliation", "Receipts"] : []),
  ];
  const [page, setPage] = useState("Dashboard"),
    [fold, toggle] = useState(false),
    [staffForm, setStaffForm] = useState(false),
    [profile, show] = useState(false),
    [query, search] = useState(""),
    [filter, choose] = useState(""),
    [offset, skip] = useState(0),
    [reverse, sort] = useState(false),
    [modal, edit] = useState<any>(null),
    [error, warn] = useState(""),
    [toast, say] = useState(""),
    [busy, wait] = useState(false),
    [file, upload] = useState<File>();
  const title = (k: string) =>
    mine && k === "Students" ? "My profile" : titles[k] || k;
  function go(k: string) {
    location.hash = k;
    if (window.innerWidth <= 930) toggle(false);
    show(false);
  }
  useEffect(() => {
    function sync() {
      const k = location.hash.slice(1);
      setPage(allowed.includes(k) ? k : "Dashboard");
      skip(0);
      search("");
      choose("");
      sort(false);
      edit(null);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => say(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const balance = (id: number) =>
    rows
      .filter((x) => x.student === id)
      .reduce(
        (s, x) =>
          s +
          (x.kind === "Fees"
            ? x.amount - x.discount
            : x.kind === "Payments" && x.status === "Confirmed"
              ? -x.amount
              : x.kind === "Refunds"
                ? x.amount
                : 0),
        0,
      );
  const payments = list("Payments").filter((r) => r.status === "Confirmed");
  const total = (arr: Row[]) => arr.reduce((s, r) => s + r.amount, 0);
  const att = list("Attendance"),
    rate = att.length
      ? Math.round(
          (att.filter((x) => ["Present", "Late"].includes(x.status)).length /
            att.length) *
            100,
        ) + "%"
      : "—";
  const metrics: Record<string, Array<string | number>> = {
    Students: ["Total students", list("Students").length],
    Courses: ["Courses", list("Courses").length],
    Batches: ["Batches", list("Batches").length],
    Payments: ["Fees collected", rupees(total(payments))],
    Attendance: ["Attendance", rate],
    Fees: [
      "Outstanding",
      rupees(list("Fees").reduce((s, r) => s + balance(r.student), 0)),
    ],
  };
  const focus =
    {
      Student: "Fees Attendance Assignments Notifications",
      Trainer: "Batches Students Attendance Submissions",
      Accountant: "Payments Fees Refunds Expenses",
      Counsellor: "Enquiries Admissions Students Batches",
      Placement: "Placements Jobs Companies Interviews",
      Operations: "Batches Timetable Tasks Support",
      HR: "Staff Trainers Leave StaffAttendance",
    }[role] || "Students Batches Payments Attendance";
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    const inMonth = (r: Row) => r.date.startsWith(d.toISOString().slice(0, 7));
    return {
      month: d.toLocaleString("en", { month: "short", timeZone: "UTC" }),
      value: menu.includes("Payments")
        ? total(payments.filter(inMonth))
        : list(focus.split(" ")[0]).filter(inMonth).length,
    };
  });
  const distribution = (
    mine
      ? ["Present", "Absent", "Late", "Excused"].map((label) => ({
          label,
          value: att.filter((r) => r.status === label).length,
        }))
      : menu.includes("Batches")
        ? list("Courses").map((c) => ({
            label: c.name,
            value: list("Students").filter((s) => get(s.batch)?.link === c.id)
              .length,
          }))
        : focus
            .split(" ")
            .map((label) => ({ label, value: list(label).length }))
  ).filter((x) => x.value);
  const recent =
    {
      Student: "Notifications",
      Trainer: "Assignments",
      Accountant: "Payments",
      Counsellor: "Enquiries",
      Operations: "Tasks",
      HR: "Staff",
      Placement: "Placements",
    }[role] || "Students";
  const dashboard = ["Dashboard", "Reports"].includes(page);
  const kind = dashboard
    ? recent
    : ["Receipts", "Reconciliation"].includes(page)
      ? "Payments"
      : page;
  const source = page === "Receipts" ? payments : list(kind);
  const matched = source.filter(
    (r) =>
      (!filter || filter === r.status) &&
      [
        r.name,
        r.notes,
        r.email,
        name(r.student),
        name(r.batch),
        name(r.link),
        r.id,
        r.date,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  if (reverse) matched.sort((a, b) => a.name.localeCompare(b.name));
  const start = (k: string, values = {}) => {
    warn("");
    upload(undefined);
    edit({
      kind: k,
      date: today(),
      student: student || null,
      status: statuses[k]?.[0] || "Active",
      token: uuid(),
      ...values,
    });
  };
  const k = modal?.kind;
  const pay = k === "Payments" && mine;
  const field = (
    key: string,
    label: string,
    type = "text",
    options?: any[],
    required = true,
  ) => {
    const props = {
      required,
      value: modal[key] ?? "",
      onChange: (e) =>
        edit({
          ...modal,
          [key]:
            type === "number" || type === "id"
              ? Number(e.target.value)
              : e.target.value,
        }),
    };
    return (
      <label>
        {label}
        {options ? (
          <select {...props}>
            <option value="">Select…</option>
            {options.map((x) => (
              <option key={x.id ?? x} value={x.id ?? x}>
                {x.name ?? x}
              </option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea {...props} />
        ) : (
          <input
            type={type}
            min={type === "number" ? 0 : undefined}
            step={type === "number" ? ".01" : undefined}
            {...props}
          />
        )}
      </label>
    );
  };
  async function save(e) {
    e.preventDefault();
    wait(true);
    warn("");
    try {
      if (modal.remove) await api("remove/" + modal.id, {});
      else {
        const r = { ...modal };
        if (pay) {
          r.status = e.nativeEvent.submitter.value;
          r.name = "Demo payment";
        }
        if (k === "Attendance") r.name = name(r.student);
        if (k === "Students" && !r.id)
          r.amount = get(get(r.batch)?.link)?.amount || 0;
        if (k === "Submissions" && mine) r.name = name(r.link);
        if (k === "Refunds") r.name = r.name || "Refund";
        if (
          file &&
          (file.size > 5000000 || (await file.slice(0, 5).text()) !== "%PDF-")
        )
          throw Error("Select a PDF up to 5 MB.");
        const id = await api("save", r);
        if (file) {
          try {
            await api("file/" + id, file);
          } catch (e) {
            await refresh();
            edit(null);
            say("Record saved without attachment. " + e.message);
            return;
          }
        }
      }
      await refresh();
      skip(0);
      say(
        modal.remove
          ? "Record removed"
          : pay && e.nativeEvent.submitter.value === "Failed"
            ? "Demo payment failed. Balance unchanged."
            : k === "Students" && !modal.id
              ? "Admission saved. Login available for " + modal.email
              : "Saved successfully",
      );
      edit(null);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const create = (key: string) =>
    write.includes(key) &&
    key !== "Fees" &&
    !(key === "Submissions" && role === "Trainer") && (
      <button className="btn" onClick={() => start(key)}>
        <Plus size={17} />
        {key === "Students"
          ? "Add student"
          : key === "Payments"
            ? mine
              ? "Pay fees"
              : "Offline payment"
            : key === "Attendance"
              ? "Mark attendance"
              : "Add record"}
      </button>
    );
  const clock = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const person = mine ? name(student) : role;
  return (
    <div className={"workspace " + (fold ? "fold" : "")}>
      <aside>
        <Logo />
        {groups.map(
          ([heading, ...items]) =>
            items.some((i) => allowed.includes(i)) && (
              <div key={heading}>
                <small>{heading}</small>
                {items
                  .filter((i) => allowed.includes(i))
                  .map((i) => {
                    const Icon = icons[i] || FileText;
                    return (
                      <button
                        key={i}
                        className={page === i ? "selected" : ""}
                        onClick={() => go(i)}
                      >
                        <Icon />
                        {title(i)}
                      </button>
                    );
                  })}
              </div>
            ),
        )}
      </aside>
      <div className="content">
        <header>
          <button aria-label="Menu" onClick={() => toggle(!fold)}>
            <Menu />
          </button>
          <span className="crumb">
            {role} portal <ChevronRight /> {title(page)}
          </span>
          <div className="flex-1" />
          {menu.includes("Notifications") && (
            <button
              aria-label="Notifications"
              onClick={() => go("Notifications")}
            >
              <Bell />
            </button>
          )}
          <button onClick={() => show(!profile)}>
            <Portrait data={data} />
            {person}
            <ChevronDown />
          </button>
          {profile && (
            <div className="profile card">
              {email}
              <Completion data={data} refresh={refresh} compact />
              <PasswordButton />
              <button
                onClick={async () => {
                  await api("logout", {});
                  location.reload();
                }}
              >
                <LogOut /> Sign out
              </button>
            </div>
          )}
        </header>
        <main>
          <div className="between">
            <div>
              <h2>
                {page === "Dashboard"
                  ? mine
                    ? "Welcome, " + person.split(" ")[0]
                    : role + " dashboard"
                  : title(page)}
              </h2>
              <span className="muted">{clock}</span>
            </div>
            {dashboard
              ? create(
                  role === "Trainer"
                    ? "Attendance"
                    : role === "Accountant"
                      ? "Payments"
                      : mine
                        ? "Payments"
                        : recent,
                )
              : page === "Admissions"
                ? create("Students")
                : page === kind && create(kind)}
          </div>
          {(page === "Dashboard" || (mine && page === "Students")) && (
            <Completion data={data} refresh={refresh} />
          )}
          {dashboard && (
            <>
              <div className="kpis">
                {focus.split(" ").map((key, i) => {
                  const Icon = icons[key] || FileText;
                  return (
                    <button className="card" key={key} onClick={() => go(key)}>
                      <span
                        style={{
                          background: colors[i] + "14",
                          color: colors[i],
                        }}
                      >
                        <Icon />
                      </span>
                      <div>
                        {metrics[key]?.[0] || title(key)}
                        <b>{metrics[key]?.[1] ?? list(key).length}</b>
                      </div>
                      <ArrowUpRight />
                    </button>
                  );
                })}
              </div>
              <div className="charts">
                <div className="card">
                  <h3>
                    {menu.includes("Payments")
                      ? "Fee collections"
                      : title(focus.split(" ")[0])}{" "}
                    <small>Last 6 months</small>
                  </h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart
                      data={months}
                      margin={{ top: 20, right: 18, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="0%"
                            stopColor="#2273f0"
                            stopOpacity=".28"
                          />
                          <stop
                            offset="100%"
                            stopColor="#2273f0"
                            stopOpacity=".01"
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="4 4" />
                      <XAxis
                        dataKey="month"
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(n) => (n >= 1000 ? n / 1000 + "k" : n)}
                      />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="value"
                        name={menu.includes("Payments") ? "INR" : "Records"}
                        stroke="#1464d6"
                        strokeWidth={3}
                        fill="url(#fill)"
                        dot={{ r: 4, fill: "white", strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="card">
                  <h3>
                    {mine
                      ? "Attendance breakdown"
                      : menu.includes("Batches")
                        ? "Students by course"
                        : "Record counts"}
                  </h3>
                  <div className="donut">
                    <PieChart width={158} height={186}>
                      <Pie
                        data={distribution}
                        nameKey="label"
                        dataKey="value"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={2}
                      >
                        {distribution.map((x, i) => (
                          <Cell key={i} fill={colors[i % 5]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                    <div>
                      {distribution.map((x, i) => (
                        <div key={i}>
                          <i style={{ background: colors[i % 5] }} />
                          {x.label} <b>{x.value}</b>
                        </div>
                      ))}
                      {!distribution.length && "No records yet"}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
          {page === "Reports" && (
            <div className="card">
              <h3>Module totals</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
                {menu.map((m) => (
                  <button key={m} onClick={() => go(m)}>
                    {title(m)} · {list(m).length}
                  </button>
                ))}
              </div>
            </div>
          )}
          {page === "Attendance" && (
            <div className="card between">
              <h3>Attendance · {rate}</h3>
              <span>
                {att.length} records ·{" "}
                {att.filter((r) => r.status === "Absent").length} absent
              </span>
            </div>
          )}
          {["Fees", "Payments", "Reconciliation", "Receipts"].includes(
            page,
          ) && (
            <div className="card between">
              <h3>
                Collected {rupees(total(payments))} · Refunds{" "}
                {rupees(total(list("Refunds")))} · Due {metrics.Fees[1]}
              </h3>
              {page === "Fees" && create("Payments")}
            </div>
          )}
          {["Users", "Permissions"].includes(page) ? (
            <div className="card">
              {page === "Users" && (
                <button className="btn" onClick={() => setStaffForm(true)}>
                  Create staff login
                </button>
              )}
              {staffForm && (
                <Registration
                  close={() => setStaffForm(false)}
                  refresh={refresh}
                  superAdmin={role === "SuperAdmin"}
                />
              )}
              {users.map((u) => (
                <div className="py-4 border-b" key={u.id}>
                  <b>{u.role}</b> ·{" "}
                  {page === "Users" ? (
                    <>
                      {u.email} {u.username && " · " + u.username}
                      <Profile value={u.profile} />
                    </>
                  ) : (
                    u.permissions.join(", ")
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="card table">
              <div className="between">
                {dashboard ? (
                  <>
                    <h3>Recent {title(kind).toLowerCase()}</h3>
                    <button onClick={() => go(kind)}>
                      View all <ChevronRight />
                    </button>
                  </>
                ) : (
                  <>
                    <label className="search">
                      <Search />
                      <input
                        placeholder="Search records"
                        value={query}
                        onChange={(e) => {
                          search(e.target.value);
                          skip(0);
                        }}
                      />
                    </label>
                    <select
                      aria-label="Status"
                      value={filter}
                      onChange={(e) => {
                        choose(e.target.value);
                        skip(0);
                      }}
                    >
                      <option value="">All statuses</option>
                      {[...new Set(source.map((r) => r.status))].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button onClick={() => sort(!reverse)}>
                      <ArrowDownUp />
                      {reverse ? "Newest" : "Sort A–Z"}
                    </button>
                  </>
                )}
              </div>
              <div className="overflow-auto">
                <table>
                  <thead>
                    <tr>
                      <th>{kind === "Students" ? "Student" : "Record"}</th>
                      <th>{kind === "Students" ? "Batch" : "Details"}</th>
                      {money.includes(kind) && <th>Amount</th>}
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matched
                      .slice(offset, offset + (dashboard ? 5 : 8))
                      .map((r) => (
                        <tr key={r.id}>
                          <td>
                            <button
                              onClick={() => start(kind, { ...r, view: true })}
                            >
                              {kind === "Students" && (
                                <strong
                                  className="avatar"
                                  style={{
                                    color: colors[r.id % 5],
                                    background: colors[r.id % 5] + "17",
                                  }}
                                >
                                  {r.name
                                    .split(" ")
                                    .map((w) => w[0])
                                    .join("")
                                    .slice(0, 2)}
                                </strong>
                              )}
                              <div>
                                {r.name}
                                <small>{r.email || "#" + r.id}</small>
                              </div>
                            </button>
                          </td>
                          <td>
                            {[
                              r.student && name(r.student),
                              r.batch && name(r.batch),
                              r.link && get(r.link) && name(r.link),
                              r.notes,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </td>
                          {money.includes(kind) && (
                            <td>
                              {rupees(r.amount)}
                              {kind === "Fees" && (
                                <small>Due {rupees(balance(r.student))}</small>
                              )}
                            </td>
                          )}
                          <td>{r.date}</td>
                          <td>
                            <span
                              className={
                                "badge " +
                                (["Absent", "Failed", "Rejected"].includes(
                                  r.status,
                                )
                                  ? "bad"
                                  : "")
                              }
                            >
                              {r.status}
                            </span>
                          </td>
                          <td>
                            <div className="flex gap-3">
                              {kind === "Enquiries" &&
                                r.status !== "Converted" && (
                                  <button
                                    onClick={() =>
                                      start("Students", {
                                        name: r.name,
                                        email: r.email,
                                        link: r.id,
                                      })
                                    }
                                  >
                                    Admit
                                  </button>
                                )}
                              {kind === "Assignments" && mine && (
                                <button
                                  onClick={() =>
                                    start("Submissions", { link: r.id })
                                  }
                                >
                                  Submit
                                </button>
                              )}
                              {kind === "Payments" &&
                                r.status === "Confirmed" && (
                                  <button
                                    onClick={() =>
                                      start(kind, { ...r, view: true })
                                    }
                                  >
                                    Receipt
                                  </button>
                                )}
                              {kind === "Documents" && r.attached && (
                                <a href={"/api/file/" + r.id}>Download</a>
                              )}
                              {write.includes(kind) &&
                                !["Payments", "Refunds"].includes(kind) &&
                                !mine && (
                                  <button
                                    aria-label="Edit"
                                    onClick={() => start(kind, r)}
                                  >
                                    <Pencil />
                                  </button>
                                )}
                              {admin &&
                                !dashboard &&
                                ![
                                  "Payments",
                                  "Refunds",
                                  "Fees",
                                  "Audit",
                                  "Admissions",
                                  "Students",
                                ].includes(kind) && (
                                  <button
                                    aria-label="Delete"
                                    onClick={() =>
                                      start(kind, { ...r, remove: true })
                                    }
                                  >
                                    <Trash2 />
                                  </button>
                                )}
                              <button
                                aria-label="Details"
                                onClick={() =>
                                  start(kind, { ...r, view: true })
                                }
                              >
                                <ChevronRight />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {!matched.length && (
                <p className="text-center">No matching records</p>
              )}
              {!dashboard && (
                <div className="between">
                  <small>
                    {matched.length} records · Page {1 + offset / 8}
                  </small>
                  <button disabled={!offset} onClick={() => skip(offset - 8)}>
                    <ChevronLeft /> Previous
                  </button>
                  <button
                    disabled={offset + 8 >= matched.length}
                    onClick={() => skip(offset + 8)}
                  >
                    Next <ChevronRight />
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {modal && (
        <div className="overlay">
          <form className="card" role="dialog" onSubmit={save}>
            <div className="between">
              <h3>
                {modal.remove
                  ? "Delete record?"
                  : modal.view
                    ? k === "Payments" && modal.status === "Confirmed"
                      ? "Fee receipt #" + modal.id
                      : k === "Certificates"
                        ? "Certificate of completion"
                        : title(k)
                    : pay
                      ? "DEMO PAYMENT"
                      : k === "Students" && !modal.id
                        ? "Register student"
                        : k === "Payments"
                          ? "Verify offline payment"
                          : title(k)}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => edit(null)}
              >
                <X />
              </button>
            </div>
            {modal.view ? (
              <>
                <Logo />
                <h2>{modal.name}</h2>
                <p>
                  {modal.email} · {modal.date} · {modal.status}
                </p>
                {modal.student && <p>Student · {name(modal.student)}</p>}
                {modal.batch && <p>Batch · {name(modal.batch)}</p>}
                {get(modal.link) && <p>{name(modal.link)}</p>}
                {money.includes(k) && (
                  <h3>
                    {rupees(modal.amount)}{" "}
                    {modal.discount > 0 &&
                      " · Discount " + rupees(modal.discount)}
                  </h3>
                )}
                <p className="whitespace-pre-wrap">{modal.notes}</p>
                {k === "Courses" && (
                  <a
                    className="btn white"
                    target="_blank"
                    rel="noopener"
                    href={"/#Courses/" + modal.id}
                  >
                    View syllabus
                  </a>
                )}
                <small>
                  Proxitech IT Solutions ·{" "}
                  {k === "Payments" && modal.name.includes("Demo")
                    ? "Simulated payment · "
                    : ""}
                  Record #{modal.id}
                </small>
                <button
                  type="button"
                  className="btn"
                  onClick={() => window.print()}
                >
                  <Printer /> Print / Save PDF
                </button>
              </>
            ) : modal.remove ? (
              <>
                <p>This will remove {modal.name}.</p>
                <button className="btn" disabled={busy}>
                  Confirm deletion
                </button>
              </>
            ) : (
              <>
                {pay && (
                  <p>
                    Simulated Razorpay checkout · No money will be transferred.
                  </p>
                )}
                {owned.includes(k) &&
                  !mine &&
                  field(
                    "student",
                    "Student",
                    "id",
                    list("Students").map((s) => ({
                      id: s.id,
                      name: s.name + " · " + name(s.batch),
                    })),
                  )}
                {links[k] &&
                  field("link", title(links[k]), "id", list(links[k]))}
                {k === "Attendance" && !modal.id && (
                  <small>
                    Choose a student by batch. To change an existing daily mark,
                    edit the original record.
                  </small>
                )}
                {!pay &&
                  k !== "Attendance" &&
                  !(k === "Submissions" && mine) &&
                  field(
                    "name",
                    k === "Payments"
                      ? "Method and reference"
                      : k === "Submissions"
                        ? "Assignment"
                        : k === "Refunds"
                          ? "Reason"
                          : "Name or title",
                  )}
                {["Students", "Trainers", "Staff", "Enquiries"].includes(k) &&
                  field("email", "Email", "email")}
                {["Students", "Materials", "Assignments", "Timetable"].includes(
                  k,
                ) &&
                  field(
                    "batch",
                    "Batch · Course",
                    "id",
                    list("Batches").map((b) => ({
                      id: b.id,
                      name: b.name + " · " + name(b.link),
                    })),
                  )}
                {k === "Batches" &&
                  field(
                    "email",
                    "Trainer login",
                    "text",
                    users
                      ? users
                          .filter((u) => u.role === "Trainer")
                          .map((u) => u.email)
                      : list("Batches")
                          .map((b) => b.email)
                          .filter((x, i, a) => a.indexOf(x) === i),
                  )}
                {k === "Students" && !modal.id && (
                  <>
                    <small>
                      Course fee{" "}
                      {rupees(get(get(modal.batch)?.link)?.amount || 0)} · Login
                      keeps the signup password. Direct admissions use the
                      initial password.
                    </small>
                    {field(
                      "discount",
                      "Approved discount (₹)",
                      "number",
                      undefined,
                      false,
                    )}
                  </>
                )}
                {k === "Payments" && modal.student && (
                  <h3>Balance {rupees(balance(modal.student))}</h3>
                )}
                {money.includes(k) &&
                  field(
                    "amount",
                    k === "Courses" ? "Course fee (₹)" : "Amount (₹)",
                    "number",
                  )}
                {k === "Fees" && field("discount", "Discount (₹)", "number")}
                {!["Payments", "Refunds"].includes(k) &&
                  field(
                    "date",
                    k === "Installments" || k === "Assignments"
                      ? "Due date"
                      : k === "Enquiries"
                        ? "Follow-up date"
                        : "Date",
                    "date",
                  )}
                {statuses[k] &&
                  !mine &&
                  !(k === "Students" && !modal.id) &&
                  field("status", "Status", "text", statuses[k])}
                {!pay &&
                  field(
                    "notes",
                    k === "Courses"
                      ? "Course overview"
                      : k === "Submissions"
                        ? mine
                          ? "Your answer"
                          : "Answer and feedback"
                        : "Notes",
                    "textarea",
                    undefined,
                    k === "Submissions",
                  )}
                {k === "Documents" && !modal.attached && (
                  <label>
                    PDF up to 5 MB
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => upload(e.target.files[0])}
                    />
                  </label>
                )}
                {k === "Payments" && !mine && (
                  <label>
                    <input type="checkbox" required /> I verified the offline
                    payment.
                  </label>
                )}
                <div className="flex gap-2">
                  <button disabled={busy} className="btn" value="Confirmed">
                    {busy
                      ? "Saving…"
                      : pay
                        ? "Simulate success"
                        : k === "Payments"
                          ? "Confirm collection"
                          : "Save"}
                  </button>
                  {pay && (
                    <button
                      className="btn white"
                      disabled={busy}
                      value="Failed"
                    >
                      Simulate failure
                    </button>
                  )}
                </div>
              </>
            )}
            {error && <div role="alert">{error}</div>}
          </form>
        </div>
      )}
    </div>
  );
}
