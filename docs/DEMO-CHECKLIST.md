# Client walkthrough

- [ ] Check all six services with docker compose ps and open /health. Use separate private browser contexts for different users. One origin shares a session.
- [ ] On / choose a course, open the syllabus and submit a new enquiry with a unique example.com email.
- [ ] In /admin/ add a course and its fee. Create a batch linked to it with trainer@proxitech.demo.
- [ ] In Enquiries edit the status and notes. Choose Admit, pick that batch and enter a discount. Inspect Students, Admissions and Fee accounts.
- [ ] Edit the student name. Sign in at /portal/ with the new email and demo password. Confirm the profile, batch and fee.
- [ ] As trainer mark attendance for this student. Create a batch assignment and add a timetable entry as admin. Reload the student's page.
- [ ] Submit an answer as student. Edit the submission as trainer, retain the answer, append feedback and choose Evaluated.
- [ ] As accountant add an installment. As student simulate a failed payment, check the unchanged balance, then simulate success. Print a receipt. Verify a partial offline collection as accountant.
- [ ] As placement coordinator add a company, link a job, schedule an interview and record the result. Add a placement linked to the job. Refresh the student's Interviews, Placements and Notifications.
- [ ] Create a certificate for the student as admin and print it from the student's portal.
- [ ] As admin compare Reports, Transactions, Refunds and Reconciliation. Review Audit log.
- [ ] Sign out of each browser. Keep real identity documents and payment details out of the demo.

## Additional release checks

- [ ] Review the published syllabus and verify Download PDF and Print. Confirm draft modules are hidden.
- [ ] Create a separate applicant via Sign up. Save a partial profile, add a fictional image, complete required fields and confirm 100%. Convert that original enquiry and verify the chosen password survives admission.
- [ ] Change a disposable account password. Confirm another session is rejected. Verify the account cannot create an administrator.
- [ ] Review learning materials, assessments, daily attendance corrections, printable certificates and student support requests.
- [ ] Check a verified offline payment, failed payment, refund and expense against report totals. Never enter bank secrets.
- [ ] Exercise staff provisioning, HR attendance, leave, operations tasks, timetable, notifications, report totals, read-only permissions and settings notes.
- [ ] Check document ownership and download after restart. Record any missing workflows separately from passed checks.
