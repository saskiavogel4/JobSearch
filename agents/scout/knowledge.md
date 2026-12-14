# Scout knowledge

## Main source: Fantastic.jobs
- Endpoint: `GET https://data.fantastic.jobs/v1/active-ats` with header `Authorization: Bearer <key>`. Jobs come straight from company career sites (300,000+ companies, refreshed hourly).
- Scout uses: `time_frame=24h`, `title` (the user's roles joined with OR, phrases in quotes), `location` (full names only: "Ohio, United States", never "OH" or "US"), `ai_experience_level=0-2` for entry level, `ai_visa_sponsorship=only` for international workers who need sponsorship, `description_format=text`, `limit` (default 20).
- Useful AI fields: work arrangement, employment type, salary range and unit (converted to yearly), experience level, key skills, visa sponsorship, and sometimes the hiring manager's name from the posting.
- Every request counts toward the plan, so Scout asks once per user per day. The free trial is 14 days with 100 requests and 500 jobs; paid plans start at $45 a month for 5,000 jobs.

## Backup source: Adzuna job search API

- Endpoint: `https://api.adzuna.com/v1/api/jobs/{country}/search/1` with `app_id`, `app_key`, `what`, `where`, `what_exclude`, `salary_min`, `max_days_old`, `sort_by=date`, `results_per_page`.
- Countries include us, gb, ca, de, au, nl, fr, in, sg, nz.
- Descriptions are snippets, not the full posting. Encourage the user to open the listing before applying.

## Search tips for entry-level roles
- Titles that usually mean entry level: junior, associate, analyst I, coordinator, assistant, trainee, graduate, new grad, intern.
- Titles that usually don't: senior, lead, principal, manager, director, head, staff.
- Broad role words ("analyst") find more; specific ones ("marketing analyst") find better fits. Use the user's own words first.

## Skills Scout recognizes
Data and tech: SQL, Excel, Tableau, Power BI, Python, R, Java, JavaScript, TypeScript, React, Node.js, C#, C++, Go, AWS, Azure, GCP, Docker, Kubernetes, Git, APIs, Linux.
Business: Salesforce, HubSpot, SAP, Jira, project management, Agile, Scrum, requirements, process mapping, accounting, budgeting, QuickBooks, forecasting, modeling, reporting.
Creative and communication: Figma, Canva, Adobe, Photoshop, Illustrator, Google Ads, Google Analytics, SEO, social media, content, email, copywriting, writing, editing, public relations, presentation.
People and service: customer service, sales, help desk, recruiting, HR, payroll, tutoring, teaching, leadership, communication.
Languages: Spanish, French, German, Mandarin.
