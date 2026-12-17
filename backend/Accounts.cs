using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using System.Text.RegularExpressions;
using static Microsoft.AspNetCore.Http.Results;

[DbContext(typeof(Db)), Migration("20261218000000_AccountProfiles")]
public class AccountProfiles : Migration
{
    protected override void Up(MigrationBuilder m) => m.Sql("""
        CREATE TABLE "ContentVersions" ("Name" text PRIMARY KEY);
        ALTER TABLE "Accounts" ADD "Username" text UNIQUE,
        ADD "Application" int UNIQUE REFERENCES "Records",
        ADD "Revision" int NOT NULL DEFAULT 0;
        """);
    protected override void Down(MigrationBuilder m) => m.Sql("""
        DROP TABLE "ContentVersions";
        ALTER TABLE "Accounts" DROP "Username", DROP "Application", DROP "Revision";
        """);
}
public record Credentials(string Password, string ConfirmPassword, string? CurrentPassword);
public record Registration(string Name, string Username, string Email, string Password, string ConfirmPassword, int? Course, string? Role);
public static class Accounts
{
    static string? Invalid(string? password, string? confirm) =>
        string.IsNullOrWhiteSpace(password) || password.Length is < 12 or > 128 ? "Use 12–128 characters for your password." :
        password != confirm ? "Passwords do not match." : null;

    public static IResult Register(Registration input, Db db, bool staff, bool super = false)
    {
        var username = (input.Username ?? "").Trim().ToLowerInvariant();
        var email = (input.Email ?? "").Trim().ToLowerInvariant();
        var name = (input.Name ?? "").Trim();
        if (Invalid(input.Password, input.ConfirmPassword) is string error)
            return BadRequest(error);
        if (name.Length is < 2 or > 100 ||
           !Regex.IsMatch(username, @"\A[a-z][a-z0-9_.-]{2,31}\z") ||
           email.Length > 180 ||
           !System.Net.Mail.MailAddress.TryCreate(email, out var address) || address.Address != email || !address.Host.Contains('.'))
            return BadRequest("Check name, username, and email.");
        if (staff && !(super && input.Role == "Admin") && input.Role is not ("Trainer" or "HR" or "Operations" or "Accountant" or "Counsellor" or "Placement"))
            return BadRequest("Select a staff role.");
        if (!staff && input.Role != null)
            return BadRequest("Public registration is for students only.");
        var course = staff ? null : db.Records.SingleOrDefault(x => x.Id == input.Course && x.Kind == "Courses" && x.Status == "Active");
        if (!staff && course == null)
            return BadRequest("Choose an active course.");
        if (db.Accounts.Any(u => u.Username == username || u.Email == email))
            return Conflict("Email or username already registered.");
        using var tx = db.Database.BeginTransaction();
        var role = staff ? input.Role! : "Applicant";
        var record = db.AddRow(!staff ? "Enquiries" : role == "Trainer" ? "Trainers" : "Staff", name,
            email: email, status: staff ? "Active" : "New", notes: staff ? role : course!.Name);
        var user = Account.Create(email, role, input.Password);
        user.Username = username;
        user.Profile = System.Text.Json.JsonSerializer.Serialize(new Dictionary<string, string> { { "Full name", name } });
        if (!staff)
            user.Application = record.Id;
        db.Accounts.Add(user);
        db.AddRow("Audit", email, notes: role + " account created");
        tx.Commit();
        return Ok();
    }

    public static IResult Change(Account user, Credentials input, Db db)
    {
        if (Invalid(input.Password, input.ConfirmPassword) is string error)
            return BadRequest(error);
        var hasher = new PasswordHasher<Account>();
        if (hasher.VerifyHashedPassword(user, user.Hash, input.CurrentPassword ?? "") == PasswordVerificationResult.Failed)
            return BadRequest("Current password is incorrect.");
        if (input.CurrentPassword == input.Password)
            return BadRequest("Choose a different password.");
        user.Hash = hasher.HashPassword(user, input.Password);
        user.Revision++;
        db.AddRow("Audit", user.Email, notes: "Password changed");
        return Ok();
    }
}
