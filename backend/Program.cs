using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using static Microsoft.AspNetCore.Http.Results;

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;
builder.Services.AddDbContext<Db>(o => o.UseNpgsql(cfg["DB"]));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddAuthentication("Session").AddCookie("Session", o =>
{
    o.Cookie.SameSite = SameSiteMode.Strict;
    o.ExpireTimeSpan = TimeSpan.FromHours(4);
    o.Events.OnValidatePrincipal = async c =>
    {
        var db = c.HttpContext.RequestServices.GetRequiredService<Db>();
        if (!int.TryParse(c.Principal?.Identity?.Name, out var id) ||
           !int.TryParse(c.Principal?.FindFirst("revision")?.Value, out var rev) ||
           !await db.Accounts.AnyAsync(u => u.Id == id && u.Revision == rev))
            c.RejectPrincipal();
    };
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();
var app = builder.Build();
var demo = cfg["DEMO_MODE"] == "true";
var password = cfg["DEMO_PASSWORD"] ?? "";
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Db>();
    db.Database.Migrate();
    if (demo)
    {
        if (password.Length < 12)
            throw new Exception("Set a demo password of at least 12 characters");
        await db.Seed(password);
        Curriculum.Install(db);
        app.UseSwagger(o => o.RouteTemplate = "api/swagger/{documentName}/swagger.json");
        app.UseSwaggerUI(o => { o.RoutePrefix = "api/swagger"; o.SwaggerEndpoint("/api/swagger/v1/swagger.json", "Proxitech"); });
    }
}
app.UseAuthentication();
app.UseAuthorization();
app.Use(async (ctx, next) =>
{
    if (ctx.Request.Method != "GET" && !ctx.Request.HasJsonContentType() && !ctx.Request.Headers.ContainsKey("X-Upload"))
    {
        ctx.Response.StatusCode = 415;
        return;
    }
    ctx.Response.Headers.CacheControl = "no-store";
    try
    {
        await next();
    }
    catch (DbUpdateException) { ctx.Response.StatusCode = 409; await ctx.Response.WriteAsJsonAsync("Duplicate record or linked data. Check email, attendance date and references."); }
});
app.MapGet("/health", (Db db) => db.Database.CanConnect() ? Ok() : StatusCode(503));
app.MapGet("/api/catalog", (Db db) => db.Records.Where(x => x.Kind == "Courses" && x.Status == "Active").Select(x => new { x.Id, x.Name, x.Amount, x.Notes }));
bool Valid(Row r) => !string.IsNullOrWhiteSpace(r.Name) && r.Name.Length <= 140 && r.Notes?.Length <= 4000 && r.Email?.Length <= 180 && r.Status?.Length <= 60 && r.Amount is >= 0 and <= 999999999 && r.Discount >= 0 && r.Discount <= r.Amount && decimal.Round(r.Amount, 2) == r.Amount && decimal.Round(r.Discount, 2) == r.Discount;
bool Email(string s) => System.Net.Mail.MailAddress.TryCreate(s, out var m) && m.Address == s && s.Contains('.');
app.MapPost("/api/enquire", (Row r, Db db) =>
{
    if (!Valid(r) || !Email(r.Email))
        return BadRequest("Enter your name and a valid email.");
    db.AddRow("Enquiries", r.Name, status: "New", notes: r.Notes, email: r.Email.ToLowerInvariant());
    return Ok();
});

app.MapGet("/api/syllabus", (Db db) => db.Records.Where(r => r.Kind == "Syllabus" && r.Status == "Published").OrderBy(r => r.Id).Select(r => new { r.Id, r.Name, r.Notes, r.Link }));
app.MapPost("/api/signup", (Registration input, Db db) => demo ? Accounts.Register(input, db, false) : NotFound());
app.MapPost("/api/login", async (Login input, Db db, HttpContext ctx) =>
{
    var login = (input.Email ?? "").Trim().ToLowerInvariant();
    var a = db.Accounts.SingleOrDefault(x => x.Email == login || x.Username == login);
    if (!demo || a == null || new PasswordHasher<Account>().VerifyHashedPassword(a, a.Hash, input.Password ?? "") == PasswordVerificationResult.Failed)
        return Unauthorized();
    await ctx.SignInAsync("Session", new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Name, a.Id.ToString()), new Claim("revision", a.Revision.ToString())], "Session")));
    return Ok(a.Role);
});
app.MapPost("/api/logout", async (HttpContext c) => { await c.SignOutAsync("Session"); return Ok(); });
var api = app.MapGroup("/api").RequireAuthorization();
Account User(HttpContext c, Db db) => db.Accounts.Find(int.Parse(c.User.Identity!.Name!))!;
api.MapPost("/profile", (ProfileInput input, HttpContext ctx, Db db) => Profiles.Save(User(ctx, db), input, db));
api.MapPost("/password", (Credentials input, HttpContext ctx, Db db) => Accounts.Change(User(ctx, db), input, db));
api.MapPost("/staff", (Registration input, HttpContext ctx, Db db) => User(ctx, db).Role is "SuperAdmin" or "Admin" ? Accounts.Register(input, db, true, User(ctx, db).Role == "SuperAdmin") : StatusCode(403));
api.MapGet("/data", (Db db, HttpContext ctx) =>
{
    var a = User(ctx, db);
    return Ok(new
    {
        a.Email,
        a.Role,
        a.Username,
        a.Profile,
        a.Photo,
        percent = Profiles.Percent(a),
        fields = Profiles.Form(Profiles.Kind(a)),
        application = a.Role == "Applicant" ? db.Records.Where(r => r.Id == a.Application).Select(r => new { r.Name, r.Date, r.Status }).SingleOrDefault() : null,
        a.Student,
        menu = Access.Menu(a),
        write = Access.Write(a),
        rows = Access.Visible(a, db.Records.OrderByDescending(r => r.Id).ToList()),
        users = a.Role is "Admin" or "SuperAdmin" ? db.Accounts.Select(u => new Account { Id = u.Id, Email = u.Email, Role = u.Role, Profile = u.Profile, Username = u.Username }).ToList().Select(u => new { u.Id, u.Email, u.Profile, u.Username, u.Role, permissions = Access.Write(u) }) : null
    });
});
api.MapPost("/save", (Row r, Db db, HttpContext ctx) =>
{
    var a = User(ctx, db);
    if (!Access.Write(a).Contains(r.Kind))
        return StatusCode(403);
    if (!Valid(r))
        return BadRequest("Check required fields, amount and discount.");
    using var tx = db.Database.BeginTransaction();
    db.Database.ExecuteSqlRaw("LOCK TABLE \"Records\" IN SHARE ROW EXCLUSIVE MODE");
    var rows = db.Records.ToList();
    var visible = Access.Visible(a, rows);
    Row? Find(int? id, string kind) => visible.Find(x => x.Id == id && x.Kind == kind);
    var old = Find(r.Id, r.Kind);
    if (r.Id != 0 && old == null)
        return StatusCode(403);
    if (a.Role == "Student")
    {
        if (old != null || r.Student != a.Student)
            return StatusCode(403);
        r.Status = r.Kind == "Payments" ? r.Status : "Submitted";
        r.Batch = null;
        r.Email = "";
    }
    if (r.Kind == "Leave" && a.Role == "Trainer")
    {
        r.Email = a.Email;
        r.Status = "Requested";
    }
    r.Email = r.Email.Trim().ToLowerInvariant();
    var student = Find(r.Student, "Students");
    var batch = Find(r.Batch, "Batches");
    if ((r.Student != null && student == null) || (r.Batch != null && batch == null))
        return StatusCode(403);
    if (r.Kind is "Attendance" or "Fees" or "Installments" or "Payments" or "Refunds" or "Submissions" or "Assessments" or "Placements" or "Interviews" or "Notifications" or "Documents" or "Certificates" or "Support")
    {
        if (student == null)
            return BadRequest("Select a student.");
        if (old != null && old.Student != r.Student)
            return BadRequest("Student cannot change.");
    }
    if (r.Kind is "Students" or "Timetable" or "Materials" or "Assignments" && batch == null)
        return BadRequest("Select a batch.");
    var required = r.Kind switch
    {
        "Batches" or "Syllabus" => "Courses",
        "Jobs" => "Companies",
        "Placements" or "Interviews" => "Jobs",
        "Submissions" => "Assignments",
        _ => null
    };
    if (required != null && Find(r.Link, required) == null)
        return BadRequest("Select a related " + required + " record.");
    if (r.Kind == "Submissions" && Find(r.Link, "Assignments")?.Batch != student?.Batch)
        return StatusCode(403);
    if (r.Kind == "Batches" && !db.Accounts.Any(x => x.Role == "Trainer" && x.Email == r.Email))
        return BadRequest("Select a trainer login.");
    if (r.Kind == "Attendance")
        r.Batch = student!.Batch;
    if (r.Kind == "Students")
    {
        if (!Email(r.Email))
            return BadRequest("A valid student email is required.");
        if (old == null)
        {
            var lead = Find(r.Link, "Enquiries");
            if (r.Link != null && (lead == null || lead.Status == "Converted"))
                return BadRequest("Check enquiry.");
            if (lead != null)
                lead.Status = "Converted";
            var course = Find(batch!.Link, "Courses")!;
            if (r.Discount > course.Amount)
                return BadRequest("Discount exceeds fee.");
            var discount = r.Discount;
            r.Amount = r.Discount = 0;
            r.Status = "Active";
            db.Records.Add(r);
            db.SaveChanges();
            var applicant = lead == null ? null : db.Accounts.SingleOrDefault(u => u.Application == lead.Id);
            if (applicant == null)
                db.Accounts.Add(Account.Create(r.Email, "Student", password, r.Id));
            else
            {
                if (applicant.Email != r.Email || applicant.Role != "Applicant")
                    return BadRequest("Use the original signup email.");
                applicant.Student = r.Id;
                applicant.Role = "Student";
                applicant.Revision++;
            }
            db.AddRow("Admissions", course.Name, r.Id, batch: r.Batch);
            var fee = db.AddRow("Fees", course.Name, r.Id, amount: course.Amount);
            fee.Discount = discount;
            db.AddRow("Notifications", "Admission confirmed · " + course.Name, r.Id);
        }
        else
        {
            db.Accounts.Single(u => u.Student == r.Id).Email = r.Email;
            db.Records.Single(x => x.Kind == "Admissions" && x.Student == r.Id).Batch = r.Batch;
        }
    }
    if (r.Kind is "Fees" or "Installments" or "Payments" or "Refunds" or "Expenses")
    {
        if (r.Amount <= 0)
            return BadRequest("Enter a positive amount.");
        var balance = Access.Balance(rows, r.Student);
        if (r.Kind == "Fees" && (old == null || r.Amount - r.Discount < old.Amount - old.Discount - balance))
            return BadRequest("Fee accounts are opened on admission. Net fee must cover confirmed collections.");
        if (r.Kind is "Payments" or "Refunds")
        {
            if (old != null || r.Token == null || r.Token == Guid.Empty)
                return BadRequest("Transactions are immutable and require a request ID.");
            if (rows.Any(x => x.Token == r.Token))
                return Conflict("Transaction already recorded.");
            if (r.Kind == "Payments")
            {
                if (r.Amount > balance)
                    return BadRequest("Payment exceeds outstanding balance.");
                if (a.Role == "Student")
                {
                    r.Name = "Demo Razorpay";
                    r.Status = r.Status == "Failed" ? "Failed" : "Confirmed";
                }
                else
                {
                    r.Name = "Verified offline · " + r.Name;
                    r.Status = "Confirmed";
                }
            }
            else
            {
                var fee = rows.Single(x => x.Student == r.Student && x.Kind == "Fees");
                if (r.Amount > fee.Amount - fee.Discount - balance)
                    return BadRequest("Refund exceeds collections.");
                r.Status = "Refunded";
            }
            r.Date = DateOnly.FromDateTime(DateTime.UtcNow);
        }
    }
    if (old != null)
    {
        if (r.Kind == "Enquiries" && db.Accounts.Any(u => u.Application == old.Id) && (old.Email != r.Email || r.Status == "Converted"))
            return BadRequest("Keep the signup email and use Admit to convert this application.");
        if (r.Kind == "Enquiries" && old.Status == "Converted")
            return BadRequest("Already admitted.");
        db.Entry(old).CurrentValues.SetValues(new
        {
            r.Name,
            r.Student,
            r.Batch,
            r.Email,
            r.Status,
            r.Amount,
            r.Discount,
            r.Link,
            r.Date,
            r.Notes
        });
    }
    else if (r.Id == 0)
        db.Records.Add(r);
    db.SaveChanges();
    if (r.Student != null && r.Kind != "Notifications")
        db.AddRow("Notifications", r.Kind + " · " + r.Status, r.Student, notes: r.Name);
    db.AddRow("Audit", a.Email, notes: r.Kind + " #" + r.Id + (old == null ? " created" : " updated"));
    tx.Commit();
    return Ok(r.Id);
});
api.MapPost("/remove/{id:int}", (int id, HttpContext ctx, Db db) =>
{
    var a = User(ctx, db);
    var r = db.Records.Find(id);
    if (a.Role is not ("Admin" or "SuperAdmin") || r == null || r.Kind is "Fees" or "Payments" or "Refunds" or "Admissions" or "Students" or "Audit")
        return StatusCode(403);
    using var tx = db.Database.BeginTransaction();
    db.Remove(r);
    db.AddRow("Audit", a.Email, notes: r.Kind + " #" + id + " removed");
    tx.Commit();
    return Ok();
});
Directory.CreateDirectory("uploads");
api.MapPost("/file/{id:int}", async (int id, Db db, HttpContext ctx) =>
{
    var a = User(ctx, db);
    var r = Access.Visible(a, db.Records.ToList()).Find(x => x.Id == id && x.Kind == "Documents");
    if (r == null || !Access.Write(a).Contains("Documents") || r.Attached)
        return StatusCode(403);
    if (ctx.Request.ContentLength is null or < 5 or > 5000000)
        return BadRequest("PDF up to 5 MB required.");
    using var stream = new MemoryStream();
    await ctx.Request.Body.CopyToAsync(stream);
    if (!stream.ToArray().AsSpan().StartsWith("%PDF-"u8))
        return BadRequest("Expected PDF.");
    r.FileKey = Guid.NewGuid().ToString("N");
    await System.IO.File.WriteAllBytesAsync("uploads/" + r.FileKey, stream.ToArray());
    db.SaveChanges();
    return Ok();
});
api.MapGet("/file/{id:int}", (int id, Db db, HttpContext ctx) =>
{
    var r = Access.Visible(User(ctx, db), db.Records.ToList()).Find(x => x.Id == id && x.Attached);
    return r == null ? NotFound() : File(Path.GetFullPath("uploads/" + r.FileKey), "application/octet-stream", "document.pdf");
});
app.Run();
record Login(string Email, string Password);
