-- Program intelligence tables. The service role used by Express bypasses RLS.
-- No policies are granted to anon or authenticated, so the browser cannot read or write these tables.

create table if not exists school_responses (
  id bigint generated always as identity primary key,
  reporting_month text not null,
  submitted_at timestamptz,
  school_name text not null,
  school_code text not null,
  district text not null,
  block text not null,
  pbl_conducted boolean not null,
  evidence_submitted boolean not null,
  classes_raw text not null,
  subjects_raw text not null,
  enrollment_c6 integer not null,
  enrollment_c7 integer not null,
  enrollment_c8 integer not null,
  att_c6_science integer not null,
  att_c6_math integer not null,
  att_c7_science integer not null,
  att_c7_math integer not null,
  att_c8_science integer not null,
  att_c8_math integer not null,
  total_enrollment integer not null,
  total_attendance integer not null,
  attendance_rate numeric not null,
  source_risk_status text not null,
  unique (school_code, reporting_month)
);

create table if not exists session_facts (
  id bigint generated always as identity primary key,
  school_code text not null,
  reporting_month text not null,
  district text not null,
  block text not null,
  grade smallint not null check (grade in (6, 7, 8)),
  subject text not null check (subject in ('Science', 'Math')),
  enrollment integer not null,
  attendance integer not null,
  pbl_conducted boolean not null,
  evidence_submitted boolean not null,
  grade_conducted boolean not null,
  subject_taught boolean not null,
  unique (school_code, reporting_month, grade, subject)
);

create table if not exists grants (
  grant_id text primary key,
  donor text not null,
  grant_name text not null,
  period_start date not null,
  period_end date not null,
  covered_districts text not null
);

create table if not exists grant_finance (
  id bigint generated always as identity primary key,
  grant_id text not null references grants (grant_id),
  reporting_month text not null,
  budget_line text not null,
  approved_budget_units numeric not null,
  monthly_utilized_units numeric not null,
  cumulative_utilized_units numeric not null,
  cumulative_utilization_rate numeric not null,
  finance_note text not null,
  unique (grant_id, reporting_month, budget_line)
);

create table if not exists grant_performance (
  grant_id text not null references grants (grant_id),
  reporting_month text not null,
  period_end_date date,
  report_due_date date,
  report_status text not null,
  covered_districts text not null,
  sampled_school_records integer not null,
  schools_completed_pbl integer not null,
  pbl_completion_rate numeric not null,
  schools_with_evidence integer not null,
  evidence_submission_rate numeric not null,
  total_enrollment integer not null,
  total_attendance integer not null,
  attendance_rate numeric not null,
  risk_status text not null,
  milestone_summary text not null,
  draft_report_text text not null,
  primary key (grant_id, reporting_month)
);

create table if not exists evidence_assets (
  record_id text primary key,
  record_type text not null,
  grant_id text not null references grants (grant_id),
  donor text not null,
  reporting_month text not null,
  district text not null,
  title text not null,
  summary_or_caption text not null,
  file_name text not null,
  relative_path text not null,
  storage_path text,
  usage_note text not null
);

create index if not exists school_responses_month_idx on school_responses (reporting_month, district, block);
create index if not exists session_facts_filter_idx on session_facts (reporting_month, district, block, grade, subject);
create index if not exists evidence_assets_grant_idx on evidence_assets (grant_id, reporting_month);

alter table school_responses enable row level security;
alter table session_facts enable row level security;
alter table grants enable row level security;
alter table grant_finance enable row level security;
alter table grant_performance enable row level security;
alter table evidence_assets enable row level security;
