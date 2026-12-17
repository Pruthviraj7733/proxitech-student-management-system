using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.AspNetCore.Identity;
using System.Text.Json.Serialization;

public class Row
{
    public int Id
    {
        get; set;
    }
    public string Kind { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Notes { get; set; } = "";
    public string Status { get; set; } = "Active";
    public DateOnly Date { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);
    public int? Student
    {
        get; set;
    }
    public int? Batch
    {
        get; set;
    }
    public int? Link
    {
        get; set;
    }
    public decimal Amount
    {
        get; set;
    }
    public decimal Discount
    {
        get; set;
    }
    public Guid? Token
    {
        get; set;
    }
    [JsonIgnore]
    public string? FileKey
    {
        get; set;
    }
    public bool Attached => FileKey != null;
}
public class Account
{
    public int Id
    {
        get; set;
    }
    public required string Email
    {
        get; set;
    }
    public required string Role
    {
        get; set;
    }
    public int? Student
    {
        get; set;
    }
    public string? Photo
    {
        get; set;
    }
    public string? Profile
    {
        get; set;
    }
    public string? EmployeeCode
    {
        get; set;
    }
    public string? Username
    {
        get; set;
    }
    public int? Application
    {
        get; set;
    }
    [System.ComponentModel.DataAnnotations.ConcurrencyCheck]
    public int Revision
    {
        get; set;
    }
    public string Hash { get; set; } = "";
    public static Account Create(string email, string role, string password, int? student = null)
    {
        var a = new Account { Email = email, Role = role, Student = student };
        a.Hash = new PasswordHasher<Account>().HashPassword(a, password);
        return a;
    }
}
public class Db(DbContextOptions<Db> options) : DbContext(options)
{
    public DbSet<Row> Records => Set<Row>();
    public DbSet<Account> Accounts => Set<Account>();
    public Row AddRow(string kind, string name, int? student = null, string status = "Active", decimal amount = 0, int? batch = null, int? link = null, string notes = "", string email = "")
    {
        var r = new Row { Kind = kind, Name = name, Student = student, Status = status, Amount = amount, Batch = batch, Link = link, Notes = notes, Email = email };
        Records.Add(r);
        SaveChanges();
        return r;
    }
    public async Task Seed(string password)
    {
        if (Accounts.Any())
            return;
        using var tx = Database.BeginTransaction();
        foreach (var role in new[] { "Admin", "SuperAdmin", "Accountant", "HR", "Counsellor", "Operations", "Placement", "Trainer" })
            Accounts.Add(Account.Create(role.ToLowerInvariant() + "@proxitech.demo", role, password));
        AddRow("Trainers", "Arjun Rao", email: "trainer@proxitech.demo");
        AddRow("Staff", "Neha Shah", notes: "Operations");
        var company = AddRow("Companies", "Meridian Cloudworks");
        var job = AddRow("Jobs", "Cloud associate", link: company.Id);
        string[] names = ["Aarav Mehta", "Diya Rao", "Ishaan Shah", "Ananya Nair", "Riya Sen", "Kabir Singh", "Mira Patel", "Arjun Roy", "Tara Das", "Dev Kumar", "Anika Joshi", "Neel Gupta", "Aditi Kale", "Rahul Jain", "Kiara Bose", "Om Reddy"];
        int i = 0;
        foreach (var (title, topics) in new[] { ("DevOps Engineering", "Linux • Git • Docker • Kubernetes • CI/CD"), ("AWS Cloud Computing", "IAM • EC2 • S3 • VPC • CloudWatch"), ("Java Full Stack", "Java • Spring Boot • SQL • React"), ("Cyber Security", "Network security • Risk analysis • Incident response"), ("Networking", "TCP/IP • Routing • Switching • Wireless") })
        {
            var c = AddRow("Courses", title, amount: 24000 + i * 1000, notes: topics);
            var b = AddRow("Batches", title.Split(' ')[0] + " 10" + i, link: c.Id, email: "trainer@proxitech.demo");
            AddRow("Timetable", title, batch: b.Id, notes: "Mon – Fri · 10:00 AM");
            AddRow("Assignments", "Module 1 exercise", batch: b.Id, notes: "Describe the first lab in your own words.");
            AddRow("Materials", "Getting started", batch: b.Id, notes: topics);
            AddRow("Enquiries", names[i], status: "New", email: $"lead{i}@example.com", notes: title);
            for (int j = 0; j < (i < 4 ? 4 : 3); j++, i++)
            {
                var email = (i == 0 ? "student" : "student" + i) + "@proxitech.demo";
                var s = AddRow("Students", names[i], batch: b.Id, email: email);
                Accounts.Add(Account.Create(email, "Student", password, s.Id));
                AddRow("Admissions", title, s.Id, batch: b.Id);
                AddRow("Fees", title, s.Id, amount: c.Amount);
                AddRow("Installments", "First installment", s.Id, amount: c.Amount / 2);
                var p = AddRow("Payments", "Offline", s.Id, "Confirmed", 10000 + i * 500);
                p.Date = p.Date.AddDays(-i * 9);
                AddRow("Notifications", "Welcome to " + title, s.Id);
                for (int k = 1; k <= 5; k++)
                {
                    var a = AddRow("Attendance", names[i], s.Id, (k + i) % 6 == 0 ? "Absent" : "Present", batch: b.Id);
                    a.Date = a.Date.AddDays(-k);
                    SaveChanges();
                }
                if (i < 4)
                    AddRow("Placements", "Cloud associate", s.Id, "Shortlisted", link: job.Id);
            }
        }
        await SaveChangesAsync();
        tx.Commit();
    }
}
[DbContext(typeof(Db)), Migration("20260101000000_Initial")]
public class Initial : Migration
{
    protected override void Up(MigrationBuilder m) => m.Sql("""
 CREATE TABLE "Records"(
 "Id" serial PRIMARY KEY,"Kind" text NOT NULL,"Name" text NOT NULL,"Email" text NOT NULL,
 "Notes" text NOT NULL,"Status" text NOT NULL,"Date" date NOT NULL,
 "Student" int REFERENCES "Records","Batch" int REFERENCES "Records","Link" int REFERENCES "Records",
 "Amount" numeric(14,2) NOT NULL CHECK("Amount">=0),"Discount" numeric(14,2) NOT NULL CHECK("Discount" BETWEEN 0 AND "Amount"),
 "Token" uuid UNIQUE,"FileKey" text);
 CREATE INDEX by_kind ON "Records"("Kind","Student");
 CREATE UNIQUE INDEX daily ON "Records"("Student","Date") WHERE "Kind"='Attendance';
 CREATE UNIQUE INDEX fees ON "Records"("Student") WHERE "Kind"='Fees';
 CREATE TABLE "Accounts"("Id" serial PRIMARY KEY,"Email" text UNIQUE NOT NULL,"Hash" text NOT NULL,"Role" text NOT NULL,"Student" int REFERENCES "Records");
 """);
    protected override void Down(MigrationBuilder m) => m.Sql("""DROP TABLE "Accounts","Records";""");
}
