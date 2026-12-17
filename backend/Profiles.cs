using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using System.Text.RegularExpressions;
using System.Text.Json;

[DbContext(typeof(Db)), Migration("20261218000001_DepartmentProfiles")]
public class DepartmentProfiles : Migration
{
    protected override void Up(MigrationBuilder m) => m.Sql("""
        ALTER TABLE "Accounts" ADD "Profile" text, ADD "EmployeeCode" text UNIQUE;
        """);
    protected override void Down(MigrationBuilder m) => m.Sql("""
        ALTER TABLE "Accounts" DROP "Profile", DROP "EmployeeCode";
        """);
}
public record Field(string Section, string Label, string Type = "text", string[]? Options = null, bool Optional = false);
public static class Profiles
{
    static readonly Field[] Contact = [
        new("Contact and address","Full name"),new("Contact and address","Phone","tel"),new("Contact and address","City"),new("Contact and address","Street address"),new("Contact and address","State or province"),
        new("Contact and address","Postal code"),new("Contact and address","Country"),
        new("Contact and address","Emergency contact name","text",null,true),
        new("Contact and address","Emergency contact phone","tel",null,true)];
    static readonly Field[] Employment = [
        new("Employment","Employee ID"),new("Employment","Job title"),
        new("Employment","Joining date","date"),new("Employment","Work location"),
        new("Employment","Employment type","select",["Full time","Part time","Contract","Internship"]),
        new("Employment","Reporting manager"),new("Employment","Years of experience","number"),
        new("Employment","Highest qualification")];
    static readonly Dictionary<string, Field[]> Departments = new()
    {
        ["Applicant"] = [
            new("Personal details","Date of birth","date"),
            new("Personal details","Preferred language"),
            new("Personal details","Guardian name","text",null,true),
            new("Personal details","Guardian phone","tel",null,true),
            new("Academic background","Qualification"),new("Academic background","College or school"),new("Academic background","Field of study"),
            new("Academic background","Graduation year","number"),
            new("Academic background","Grade or CGPA","text",null,true),
            new("Academic background","Current status","select",["Studying","Graduate","Employed","Seeking work","Career break"]),
            new("Training preferences","Learning mode","select",["Classroom","Online","Hybrid"]),
            new("Training preferences","Preferred schedule","select",["Weekday mornings","Weekday evenings","Weekends","Flexible"]),
            new("Training preferences","Preferred start date","date"),new("Training preferences","Career goal"),
            new("Training preferences","Prior skills","text",null,true)],
        ["Trainer"] = [new("Teaching", "Primary technology"), new("Teaching", "Courses taught"), new("Teaching", "Certifications", "text", null, true), new("Teaching", "Teaching availability"), new("Teaching", "Delivery mode", "select", ["Online", "Classroom", "Hybrid"])],
        ["HR"] = [new("Human resources", "HR function", "select", ["Recruitment", "People operations", "Learning and development", "Generalist"]), new("Human resources", "Teams supported"), new("Human resources", "Office shift")],
        ["Accountant"] = [new("Finance", "Finance function", "select", ["Collections", "Reconciliation", "Expenses", "General accounts"]), new("Finance", "Cost centre"), new("Finance", "Accounting software")],
        ["Counsellor"] = [new("Admissions", "Programmes covered"), new("Admissions", "Counselling languages"), new("Admissions", "Consultation hours")],
        ["Operations"] = [new("Operations", "Campus or branch"), new("Operations", "Shift"), new("Operations", "Rooms or resources managed")],
        ["Placement"] = [new("Placements", "Industry sectors"), new("Placements", "Hiring regions"), new("Placements", "Cohorts supported")],
        ["Admin"] = [new("Administration", "Institute branch"), new("Administration", "Responsibilities"), new("Administration", "Escalation contact")],
    };
    public static Field[] Form(string role) => Departments.TryGetValue(role, out var fields) ?
        [.. Contact, .. (role == "Applicant" ? Array.Empty<Field>() : Employment), .. fields] : [];
    public static string? Validate(string role, Dictionary<string, string>? details)
    {
        if (details == null)
            return "Complete the profile.";
        var fields = Form(role);
        if (details.Keys.Except(fields.Select(f => f.Label)).Any())
            return "Unexpected field for this department.";
        foreach (var f in fields)
        {
            var v = details.GetValueOrDefault(f.Label)?.Trim();
            if (string.IsNullOrEmpty(v))
            {
                continue;
            }
            if (v.Length > 180 || f.Options != null && !f.Options.Contains(v) ||
               f.Type == "tel" && !Regex.IsMatch(v, @"\A\+?[0-9]{7,15}\z") ||
               f.Type == "date" && (!DateOnly.TryParseExact(v, "yyyy-MM-dd", out var d) || d.Year < 1900 || f.Label == "Date of birth" && d >= DateOnly.FromDateTime(DateTime.UtcNow)) ||
               f.Type == "number" && (!int.TryParse(v, out var n) || (f.Label == "Graduation year" ? n < 1900 || n > DateTime.UtcNow.Year + 10 : n < 0 || n > 80)))
                return "Check " + f.Label;
        }
        return null;
    }
    public static string Kind(Account a) => a.Role switch { "Student" => "Applicant", "SuperAdmin" => "Admin", _ => a.Role };
    public static Dictionary<string, string> Details(Account a) => JsonSerializer.Deserialize<Dictionary<string, string>>(a.Profile ?? "{}")!;
    public static int Percent(Account a)
    {
        var required = Form(Kind(a)).Where(f => !f.Optional).ToArray();
        var values = Details(a);
        var count = required.Count(f => !string.IsNullOrWhiteSpace(values.GetValueOrDefault(f.Label))) + (a.Photo == null ? 0 : 1);
        return count * 100 / (required.Length + 1);
    }
    public static IResult Save(Account a, ProfileInput input, Db db)
    {
        if (Validate(Kind(a), input.Details) is string error)
            return Results.BadRequest(error);
        if (input.Photo != null)
        {
            if (input.Photo.Length > 320000)
                return Results.BadRequest("Photo too large.");
            byte[] bytes;
            try
            {
                bytes = Convert.FromBase64String(input.Photo);
            }
            catch (FormatException) { return Results.BadRequest("Invalid photo."); }
            if (bytes.Length < 128 || bytes[0] != 255 || bytes[1] != 216 || bytes[2] != 255 || bytes[^2] != 255 || bytes[^1] != 217)
                return Results.BadRequest("Select a valid photo.");
            a.Photo = input.Photo;
        }
        else
            a.Photo = null;
        var values = input.Details!.Where(kv => !string.IsNullOrWhiteSpace(kv.Value)).ToDictionary(kv => kv.Key, kv => kv.Value.Trim());
        a.Profile = JsonSerializer.Serialize(values);
        a.EmployeeCode = values.GetValueOrDefault("Employee ID")?.ToUpperInvariant();
        db.AddRow("Audit", a.Email, notes: "Updated personal profile");
        return Results.Ok(Percent(a));
    }
}
public record ProfileInput(Dictionary<string, string>? Details, string? Photo);

[DbContext(typeof(Db)), Migration("20261218000002_Avatars")]
public class Avatars : Migration
{
    protected override void Up(MigrationBuilder m) => m.Sql("""ALTER TABLE "Accounts" ADD "Photo" text;""");
    protected override void Down(MigrationBuilder m) => m.Sql("""ALTER TABLE "Accounts" DROP "Photo";""");
}
