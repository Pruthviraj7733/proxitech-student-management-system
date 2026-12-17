public static class Access
{
    public const string All = "Students Enquiries Admissions Courses Syllabus Batches Timetable Attendance Fees Installments Payments Refunds Trainers Staff Materials Assignments Submissions Assessments Placements Companies Jobs Interviews Expenses Notifications Documents Certificates Support Leave Tasks StaffAttendance Settings Audit";
    public static string[] Menu(Account a) => (a.Role switch
    {
        "Student" => "Students Courses Syllabus Batches Timetable Attendance Fees Installments Payments Refunds Materials Assignments Submissions Assessments Certificates Placements Interviews Notifications Documents Support",
        "Trainer" => "Courses Syllabus Batches Students Timetable Attendance Materials Assignments Submissions Assessments Leave",
        "Counsellor" => "Enquiries Students Admissions Courses Batches",
        "Accountant" => "Students Fees Installments Payments Refunds Expenses",
        "HR" => "Staff Trainers StaffAttendance Leave",
        "Placement" => "Students Companies Jobs Interviews Placements",
        "Operations" => "Students Courses Batches Timetable Tasks Notifications Support",
        "Admin" or "SuperAdmin" => All,
        _ => ""
    }).Split(' ');
    public static string[] Write(Account a) => (a.Role switch
    {
        "Student" => "Payments Submissions Support Documents",
        "Trainer" => "Attendance Materials Assignments Submissions Assessments Leave",
        "Counsellor" => "Enquiries Students",
        "Accountant" => "Installments Payments Refunds Expenses Fees",
        "HR" => "Staff Trainers StaffAttendance Leave",
        "Placement" => "Companies Jobs Interviews Placements",
        "Operations" => "Batches Timetable Tasks Notifications Support",
        "Admin" or "SuperAdmin" => All.Replace(" Admissions", "").Replace(" Audit", ""),
        _ => ""
    }).Split(' ');
    public static List<Row> Visible(Account a, List<Row> rows)
    {
        var menu = Menu(a);
        var batches = rows.Where(r => r.Kind == "Batches" && (a.Role == "Trainer" ? r.Email == a.Email : r.Id == a.StudentBatch(rows))).ToArray();
        var courses = batches.Select(b => b.Link).ToArray();
        var ids = batches.Select(b => (int?)b.Id).ToArray();
        var students = rows.Where(r => r.Kind == "Students" && ids.Contains(r.Batch)).Select(r => (int?)r.Id).ToArray();
        return rows.Where(r => menu.Contains(r.Kind) && (a.Role is not ("Student" or "Trainer") || (r.Kind switch
        {
            "Students" => a.Role == "Student" ? a.Student == r.Id : students.Contains(r.Id),
            "Batches" => ids.Contains(r.Id),
            "Courses" => courses.Contains(r.Id),
            "Syllabus" => courses.Contains(r.Link) && r.Status == "Published",
            "Leave" => r.Email == a.Email,
            _ => r.Student != null ? (a.Role == "Student" ? a.Student == r.Student : students.Contains(r.Student)) : r.Batch != null && ids.Contains(r.Batch)
        }))).ToList();
    }
    static int? StudentBatch(this Account a, List<Row> rows) => rows.Find(r => r.Id == a.Student)?.Batch;
    public static decimal Balance(IEnumerable<Row> rows, int? id) => rows.Where(r => r.Student == id).Sum(r => r.Kind switch
    {
        "Fees" => r.Amount - r.Discount,
        "Payments" when r.Status == "Confirmed" => -r.Amount,
        "Refunds" => r.Amount,
        _ => 0
    });
}
