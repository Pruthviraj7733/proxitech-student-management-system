import { useState, useEffect } from "react";
import { Download, Printer } from "lucide-react";
import { Row, api } from "./main";
const overview: Record<string, string[]> = {
  "DevOps Engineering": [
    "Basic shell commands and familiarity with a programming language.",
    "Build a release pipeline, operate containers and recover a service after a faulty deployment.",
  ],
  "AWS Cloud Computing": [
    "Basic networking, IP addressing and operating systems.",
    "Design a resilient AWS architecture, apply least privilege and estimate running costs.",
  ],
  "Java Full Stack": [
    "Basic programming concepts, variables and loops.",
    "Build and test a full web application with React, Spring Boot and PostgreSQL.",
  ],
  "Cyber Security": [
    "Basic computing and an understanding of networks.",
    "Assess risk, review access controls and coordinate recovery from a simulated incident.",
  ],
  Networking: [
    "Comfort with computer hardware and simple arithmetic.",
    "Plan an IP network, segment traffic, configure routing in a simulator and diagnose connectivity problems.",
  ],
};
export function Syllabus({ course }: { course: Row }) {
  const [modules, set] = useState<Row[]>([]),
    [ready, loaded] = useState(false),
    [error, warn] = useState("");
  const [prereq, outcome] = overview[course.name] || [
    "Contact admissions for entry requirements.",
    course.notes,
  ];
  useEffect(() => {
    let live = true;
    loaded(false);
    warn("");
    api("syllabus")
      .then((rows) => {
        if (live) {
          set(
            rows
              .filter((r) => r.link === course.id)
              .sort((a, b) => a.name.localeCompare(b.name)),
          );
          loaded(true);
        }
      })
      .catch((e) => warn(e.message));
    return () => {
      live = false;
    };
  }, [course.id]);
  async function download() {
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      let y = 0,
        page = 0;
      function header() {
        if (page++) pdf.addPage();
        pdf.setFillColor("#084A9E").rect(0, 0, 595, 6, "F");
        pdf
          .setFont("helvetica", "bold")
          .setFontSize(11)
          .setTextColor("#084A9E")
          .text("PROXITECH  /  IT SOLUTIONS", 44, 40);
        pdf
          .setFontSize(9)
          .setTextColor("#526680")
          .text("COURSE SYLLABUS     /     " + page, 550, 40, {
            align: "right",
          });
        pdf
          .setFontSize(22)
          .setTextColor("#10213c")
          .text(course.name.slice(0, 40), 44, 77);
        pdf
          .setFontSize(9)
          .setTextColor("#64748b")
          .text(
            "Proxitech IT Solutions    /    " + new Date().getFullYear(),
            44,
            815,
          );
        y = 112;
      }
      function block(title, text) {
        if (y > 674) header();
        for (const [str, bold] of [
          [title, true],
          [text, false],
        ] as const) {
          pdf
            .setFont("helvetica", bold ? "bold" : "normal")
            .setFontSize(bold ? 13 : 11);
          const lines = pdf.splitTextToSize(
            str.replace(/—/g, "-").replace(/₹/g, "INR "),
            500,
          );
          for (const line of lines) {
            if (y > 780) header();
            pdf
              .setFont("helvetica", bold ? "bold" : "normal")
              .setFontSize(bold ? 13 : 11)
              .setTextColor(bold ? "#084a9e" : "#25384e")
              .text(line, 44, y);
            y += bold ? 21 : 16;
          }
        }
        y += 14;
      }
      header();
      block("Learning outcome", outcome);
      block("Prerequisites", prereq);
      if (course.notes !== outcome) block("Course overview", course.notes);
      modules.forEach((m, i) => {
        if (i === 4 && modules.length === 7 && page === 1) header();
        block(m.name, m.notes);
      });
      pdf.save(course.name.replace(/[^a-z0-9]+/gi, "-") + "-Syllabus.pdf");
    } catch {
      warn("Download unavailable. Choose Print and select Save as PDF.");
    }
  }
  return (
    <article className="syllabus">
      <div className="flex flex-wrap gap-3 actions">
        <button className="btn" disabled={!ready} onClick={download}>
          <Download />
          Download PDF
        </button>
        <button
          disabled={!ready}
          className="btn white"
          onClick={() => window.print()}
        >
          <Printer />
          Print
        </button>
        <a href="/#Courses">All courses</a>
      </div>
      <div className="overview">
        <div>
          <h3>Learning outcome</h3>
          <p>{outcome}</p>
        </div>
        <div>
          <h3>Prerequisites</h3>
          <p>{prereq}</p>
        </div>
      </div>
      <h3>Course syllabus</h3>
      <p className="whitespace-pre-wrap">{course.notes}</p>
      {error && <p role="alert">{error}</p>}
      {!ready && !error && <p>Loading modules…</p>}
      {modules.map((m) => {
        const [description, lab] = m.notes.split("Lab — ");
        return (
          <section key={m.id}>
            <h3>{m.name}</h3>
            <p>{description}</p>
            {lab && (
              <p className="lab">
                <b>Practical lab</b> · {lab}
              </p>
            )}
          </section>
        );
      })}
      <a className="btn actions" href={"/portal/#signup/" + course.id}>
        Apply for this course
      </a>
    </article>
  );
}
