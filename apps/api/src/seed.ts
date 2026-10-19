import bcrypt from "bcryptjs";
import { pool, query, queryOne } from "./db";
import { calcCompleteness } from "./lib/helpers";
import { DEFAULT_DEPARTMENTS, ensureDefaultDepartments, loadDepartments } from "./lib/departments";

const INDUSTRIES = ["Software", "Telecommunications", "Banking", "Education", "Manufacturing", "Consulting", "Healthcare", "Public Sector"];
const COMPANIES = [
  "Systems Limited",
  "NETSOL Technologies",
  "10Pearls",
  "Jazz",
  "Telenor Pakistan",
  "HBL",
  "Meezan Bank",
  "Nestlé Pakistan",
  "Packages Limited",
  "Careem",
  "Daraz",
  "Nayatel",
  "PTCL",
  "Fatima Group",
  "USP Faculty",
];
const CITIES = ["Multan", "Lahore", "Karachi", "Islamabad", "Faisalabad", "Bahawalpur", "Rahim Yar Khan"];
const FIRST = [
  "Ayesha", "Fatima", "Humna", "Sanyha", "Zainab", "Maryam", "Hira", "Sana", "Noor", "Maha", "Amina", "Iqra",
  "Ali", "Hassan", "Ahmed", "Usman", "Bilal", "Omar", "Ibrahim", "Hamza", "Saad", "Zain", "Faisal", "Daniyal",
];
const LAST = ["Khan", "Malik", "Hashmi", "Qureshi", "Butt", "Raza", "Sheikh", "Chaudhry", "Syed", "Ahmad", "Bajwa", "Rehman", "Gill", "Nawaz"];
const SKILLS = [
  "JavaScript", "TypeScript", "React", "Node.js", "Python", "Java", "SQL", "Project Management",
  "Data Analysis", "UI/UX", "DevOps", "Machine Learning", "Accounting", "Digital Marketing", "Networking",
];
const JOB_TITLES = ["Software Engineer", "Senior Software Engineer", "Analyst", "Product Manager", "Lecturer", "Network Engineer", "QA Engineer", "Data Analyst"];

function pick<T>(arr: T[], i: number) {
  return arr[i % arr.length];
}

export async function backfillFeatureData() {
  try {
    const emp = await queryOne("SELECT COUNT(*) AS c FROM Employment_History");
    if (!emp || emp.c === 0) {
      const profiles = await query("SELECT ProfileID, Company, JobTitle, GradYear FROM Profiles WHERE Company IS NOT NULL AND Company <> ''");
      for (const p of profiles as any[]) {
        await query("INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, IsCurrent) VALUES (?, ?, ?, ?, 1)", [
          p.ProfileID,
          p.Company,
          p.JobTitle,
          p.GradYear,
        ]);
      }
      const ayesha = await queryOne(
        `SELECT p.ProfileID FROM Profiles p JOIN Users u ON u.UserID = p.UserID WHERE u.Email = 'alumni@usp.edu.pk'`
      );
      if (ayesha) {
        await query(
          "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, EndYear, IsCurrent) VALUES (?, 'NETSOL Technologies', 'Software Engineer', 2018, 2021, 0)",
          [ayesha.ProfileID]
        );
        await query(
          "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, EndYear, IsCurrent) VALUES (?, 'USP Faculty', 'Teaching Assistant', 2016, 2018, 0)",
          [ayesha.ProfileID]
        );
      }
      console.log("Backfilled employment history");
    }
    const sess = await queryOne("SELECT COUNT(*) AS c FROM Mentorship_Sessions");
    if (!sess || sess.c === 0) {
      const active = await queryOne("SELECT MentorshipID, AlumnusUserID FROM Mentorships WHERE Status = 'active' LIMIT 1");
      if (active) {
        await query(
          "INSERT INTO Mentorship_Sessions (MentorshipID, SessionDate, Notes, CreatedByUserID) VALUES (?, DATE_SUB(CURDATE(), INTERVAL 5 DAY), ?, ?)",
          [active.MentorshipID, "Reviewed CV and set a mock-interview plan for Systems Limited roles.", active.AlumnusUserID]
        );
        console.log("Backfilled mentorship session");
      }
    }
    const admin = await queryOne("SELECT UserID FROM Users WHERE Email = 'admin@usp.edu.pk'");
    if (!admin) {
      const hash = await bcrypt.hash("Password123!", 12);
      try {
        await query(
          "INSERT INTO Users (Email, PasswordHash, Role, FullName, UniversityID, Department, IsVerified) VALUES (?, ?, 'admin', ?, ?, ?, 1)",
          ["admin@usp.edu.pk", hash, "Dr. Imran Saleem", "USP-ADM-001", "CS"]
        );
        console.log("Backfilled admin account");
      } catch (err) {
        if (!/Duplicate/.test((err as Error).message)) throw err;
      }
    }
    const pending = await queryOne("SELECT UserID FROM Users WHERE Email = 'pending@usp.edu.pk'");
    if (!pending) {
      const hash = await bcrypt.hash("Password123!", 12);
      try {
        await query(
          "INSERT INTO Users (Email, PasswordHash, Role, FullName, UniversityID, Department, IsVerified) VALUES (?, ?, 'alumni', ?, ?, ?, 0)",
          ["pending@usp.edu.pk", hash, "Pending Verification", "USP-PEND-001", "CS"]
        );
        console.log("Backfilled pending verification account");
      } catch (err) {
        if (!/Duplicate/.test((err as Error).message)) throw err;
      }
    }
  } catch (err) {
    console.log("Backfill skipped:", (err as Error).message);
  }
}

export async function seedAll(force = false) {
  await ensureDefaultDepartments();
  const catalog = await loadDepartments(true);
  const DEPARTMENTS = (catalog.length ? catalog : DEFAULT_DEPARTMENTS).map((d) => d.code);

  const count = await queryOne("SELECT COUNT(*) AS c FROM Users");
  if (count && count.c > 0 && !force) {
    console.log(`Seed skipped (${count.c} users already present)`);
    await backfillFeatureData();
    return;
  }

  const hash = await bcrypt.hash("Password123!", 12);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    async function insertUser(email: string, role: string, name: string, dept: string | null, verified: number, uniId: string) {
      const [result] = (await conn.query(
        "INSERT INTO Users (Email, PasswordHash, Role, FullName, UniversityID, Department, IsVerified) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [email, hash, role, name, uniId, dept, verified]
      )) as any;
      return result.insertId as number;
    }

    await insertUser("admin@usp.edu.pk", "admin", "Dr. Imran Saleem", "CS", 1, "USP-ADM-001");
    const alumniId = await insertUser("alumni@usp.edu.pk", "alumni", "Ayesha Khan", "CS", 1, "USP-AL-2018-041");
    const studentId = await insertUser("student@usp.edu.pk", "student", "Ali Raza", "CS", 1, "USP-ST-2022-118");
    await insertUser("viewer@usp.edu.pk", "viewer", "Accreditation Office", null, 1, "USP-ACC-001");
    await insertUser("pending@usp.edu.pk", "alumni", "Pending Verification", "CS", 0, "USP-PEND-001");

    for (const s of SKILLS) {
      await conn.query("INSERT IGNORE INTO Skills (SkillName) VALUES (?)", [s]);
    }
    const skillRows = ((await conn.query("SELECT SkillID, SkillName FROM Skills")) as any)[0] as { SkillID: number; SkillName: string }[];

    async function makeProfile(
      userId: number,
      opts: {
        company: string;
        title: string;
        year: number;
        industry: string;
        degree: string;
        city: string;
        mentor: boolean;
        phone: string;
        skills: string[];
      }
    ) {
      const completeness = calcCompleteness({
        phone: opts.phone,
        location: opts.city,
        company: opts.company,
        jobTitle: opts.title,
        industry: opts.industry,
        gradYear: opts.year,
        degree: opts.degree,
        bio: "USP graduate contributing to the Alumni–Student Bridge.",
        linkedInURL: "https://linkedin.com/in/usp-alumni",
        skillCount: opts.skills.length,
      });
      const [result] = (await conn.query(
        `INSERT INTO Profiles (UserID, Phone, Company, JobTitle, GradYear, Industry, Degree, Bio, LinkedInURL, Location, MentorBadge, HideContact, Completeness)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          userId,
          opts.phone,
          opts.company,
          opts.title,
          opts.year,
          opts.industry,
          opts.degree,
          `${opts.title} at ${opts.company}. Open to supporting USP students with career advice and referrals.`,
          "https://linkedin.com/in/usp-alumni",
          opts.city,
          opts.mentor ? 1 : 0,
          completeness,
        ]
      )) as any;
      const profileId = result.insertId;
      for (const name of opts.skills) {
        const sk = skillRows.find((s) => s.SkillName === name) || skillRows[0];
        await conn.query("INSERT IGNORE INTO Profile_Skills (ProfileID, SkillID) VALUES (?, ?)", [profileId, sk.SkillID]);
      }
      await conn.query(
        "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, IsCurrent) VALUES (?, ?, ?, ?, 1)",
        [profileId, opts.company, opts.title, opts.year]
      );
      return profileId;
    }

    await conn.query("INSERT INTO Profiles (UserID) VALUES (?)", [studentId]);
    await makeProfile(alumniId, {
      company: "Systems Limited",
      title: "Senior Software Engineer",
      year: 2018,
      industry: "Software",
      degree: "BS Computer Science",
      city: "Lahore",
      mentor: true,
      phone: "0300-1112233",
      skills: ["JavaScript", "TypeScript", "React", "Node.js", "SQL"],
    });
    const [ayeshaRows] = (await conn.query("SELECT ProfileID FROM Profiles WHERE UserID = ?", [alumniId])) as any;
    const ayeshaProfile = ayeshaRows[0];
    if (ayeshaProfile) {
      await conn.query(
        "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, EndYear, IsCurrent) VALUES (?, 'NETSOL Technologies', 'Software Engineer', 2018, 2021, 0)",
        [ayeshaProfile.ProfileID]
      );
      await conn.query(
        "INSERT INTO Employment_History (ProfileID, Company, JobTitle, StartYear, EndYear, IsCurrent) VALUES (?, 'USP Faculty', 'Teaching Assistant', 2016, 2018, 0)",
        [ayeshaProfile.ProfileID]
      );
    }

    const alumniIds: number[] = [alumniId];
    for (let i = 0; i < 100; i++) {
      const dept = pick(DEPARTMENTS, i);
      const name = `${pick(FIRST, i)} ${pick(LAST, i * 3)}`;
      const email = `alumni${i + 1}@usp.edu.pk`;
      const id = await insertUser(email, "alumni", name, dept, 1, `USP-AL-${2010 + (i % 14)}-${100 + i}`);
      alumniIds.push(id);
      await makeProfile(id, {
        company: pick(COMPANIES, i),
        title: pick(JOB_TITLES, i),
        year: 2010 + (i % 14),
        industry: pick(INDUSTRIES, i),
        degree: `BS ${dept}`,
        city: pick(CITIES, i),
        mentor: i % 3 !== 0,
        phone: `0300${String(1000000 + i).slice(0, 7)}`,
        skills: [pick(SKILLS, i), pick(SKILLS, i + 2), pick(SKILLS, i + 5)],
      });
    }

    const studentIds: number[] = [studentId];
    for (let i = 0; i < 50; i++) {
      const dept = pick(DEPARTMENTS, i);
      const name = `${pick(FIRST, i + 4)} ${pick(LAST, i + 1)}`;
      const email = `student${i + 1}@usp.edu.pk`;
      const id = await insertUser(email, "student", name, dept, 1, `USP-ST-2022-${200 + i}`);
      studentIds.push(id);
      await conn.query("INSERT INTO Profiles (UserID, Degree, GradYear, Location, Completeness) VALUES (?, ?, ?, ?, ?)", [
        id,
        `BS ${dept}`,
        2026,
        "Multan",
        30,
      ]);
    }

    const jobSpecs = [
      ["Junior Software Engineer", "Systems Limited", "Build and maintain web services used by enterprise clients.", "JavaScript, SQL, Git", "Lahore"],
      ["Frontend Intern", "10Pearls", "Assist the product team with React interfaces for banking portals.", "React, CSS, TypeScript", "Karachi"],
      ["IT Support Associate", "USP Faculty", "Support campus labs and faculty computing.", "Networking, Windows", "Multan"],
      ["Data Analyst", "HBL", "Prepare credit and branch performance dashboards.", "SQL, Excel, Python", "Lahore"],
      ["QA Engineer", "NETSOL Technologies", "Write test plans for auto-finance platforms.", "Manual testing, Jira", "Lahore"],
      ["Network Engineer", "Jazz", "Monitor RAN and core network tickets.", "CCNA, Linux", "Islamabad"],
      ["Product Analyst", "Careem", "Support marketplace experiments in Punjab cities.", "SQL, Excel", "Lahore"],
      ["Lecturer (CS)", "USP Faculty", "Teach programming fundamentals to first-year cohorts.", "Java, Pedagogy", "Multan"],
      ["Backend Engineer", "Daraz", "Scale order APIs for peak campaigns.", "Node.js, MySQL", "Karachi"],
      ["DevOps Associate", "Nayatel", "Automate deployment pipelines.", "Linux, CI/CD", "Islamabad"],
    ];

    const createdJobIds: number[] = [];
    for (let i = 0; i < 20; i++) {
      const spec = pick(jobSpecs, i);
      const poster = alumniIds[i % alumniIds.length];
      const dept = pick(DEPARTMENTS, i);
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 20 + (i % 40));
      const [result] = (await conn.query(
        `INSERT INTO Jobs (PostedByUserID, Title, Company, Description, Requirements, Location, Deadline, RecommendToDepartment, Department)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [poster, spec[0], spec[1], spec[2], spec[3], spec[4], deadline.toISOString().slice(0, 10), i % 2 === 0 ? 1 : 0, dept]
      )) as any;
      createdJobIds.push(result.insertId);
    }

    await conn.query(
      "INSERT INTO Job_Applications (JobID, StudentUserID, CoverNote, Status) VALUES (?, ?, ?, 'applied')",
      [createdJobIds[0], studentId, "I completed the university web engineering course and can contribute immediately."]
    );

    const eventTitles = [
      ["Alumni Homecoming 2026", "Campus lawn + CS block auditorium"],
      ["CS Career Clinic", "Software Engineering Lab"],
      ["Mentorship Kick-off", "Seminar Hall A"],
      ["Women in Computing Meetup", "IT Block Conference Room"],
      ["Startup Founders Circle", "Business Incubation Centre"],
      ["Ramadan Iftar with Alumni", "Main Mosque Courtyard"],
      ["HEC Outcome Review Briefing", "VC Secretariat"],
      ["Mock Interviews — Systems Ltd", "CS Seminar Room"],
      ["Multan Tech Mixer", "Pearl-Continental Multan"],
      ["Convocation Networking Hour", "Jinnah Hall"],
    ];
    for (let i = 0; i < 20; i++) {
      const spec = pick(eventTitles, i);
      const when = new Date();
      when.setDate(when.getDate() + (i % 2 === 0 ? 7 + i : -10 + i));
      const [result] = (await conn.query(
        `INSERT INTO Events (CreatedByUserID, Title, Description, EventDate, Department, Capacity, VenueDetails)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          alumniId,
          spec[0] + (i >= 10 ? ` (${i})` : ""),
          "University of Southern Punjab alumni and student networking session.",
          when,
          pick(DEPARTMENTS, i),
          40 + (i % 5) * 10,
          spec[1],
        ]
      )) as any;
      if (i < 8) {
        await conn.query("INSERT INTO Event_Participants (EventID, UserID, RSVPStatus) VALUES (?, ?, 'going')", [result.insertId, studentId]);
        await conn.query("INSERT INTO Event_Participants (EventID, UserID, RSVPStatus) VALUES (?, ?, 'going')", [result.insertId, alumniId]);
      }
    }

    await conn.query(
      `INSERT INTO Mentorships (AlumnusUserID, StudentUserID, Status, PersonalStatement, RequestedAt, AcceptedAt)
       VALUES (?, ?, 'active', ?, DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY))`,
      [
        alumniId,
        studentIds[1] || studentId,
        "I am a final-year CS student preparing for software interviews and would value structured guidance.",
      ]
    );
    await conn.query(
      `INSERT INTO Mentorships (AlumnusUserID, StudentUserID, Status, PersonalStatement)
       VALUES (?, ?, 'pending', ?)`,
      [alumniId, studentId, "I would like mentorship on moving from academic projects into a first software engineering role in Lahore."]
    );

    const [activeRows] = (await conn.query("SELECT MentorshipID FROM Mentorships WHERE Status='active' AND AlumnusUserID = ? LIMIT 1", [alumniId])) as any;
    const activeMent = activeRows[0];
    if (activeMent) {
      await conn.query(
        "INSERT INTO Mentorship_Sessions (MentorshipID, SessionDate, Notes, CreatedByUserID) VALUES (?, DATE_SUB(CURDATE(), INTERVAL 5 DAY), ?, ?)",
        [activeMent.MentorshipID, "Reviewed CV and set a mock-interview plan for Systems Limited roles.", alumniId]
      );
    }

    await conn.query(
      "INSERT INTO Notifications (UserID, Type, Title, Body, Payload) VALUES (?, 'system', ?, ?, ?)",
      [alumniId, "Seed data loaded", "Demo accounts and sample alumni records are ready for the FYP viva.", JSON.stringify({})]
    );

    await conn.commit();
    console.log("Seed complete: 4 demo roles, 100 alumni, 50 students, 20 jobs, 20 events");
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  seedAll(true)
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
