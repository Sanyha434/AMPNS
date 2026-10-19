"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, ErrorNote, PageHead, useToast } from "@/components/ui";
import { formatDepartment } from "@/lib/departments";

export default function MentorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [statement, setStatement] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/profiles/${params.id}`).then((d) => setProfile(d.profile)).catch((err: any) => setError(err.message));
  }, [params.id]);

  async function requestMentorship(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const text = statement.trim();
    if (text.length < 5 || text.length > 200) {
      setError("Write a short personal statement (5–200 characters).");
      return;
    }
    try {
      await api("/api/mentorships", {
        method: "POST",
        body: JSON.stringify({ alumnusUserId: Number(params.id), personalStatement: text }),
      });
      toast.show("Request sent. The alumnus will accept or decline from Mentorship.");
      router.push("/mentors");
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (!profile) return null;
  const canRequest = user?.role === "student";

  return (
    <>
      <PageHead kicker="Request mentorship" title={profile.FullName} />
      <div className="grid two">
        <Card>
          <p>
            {profile.JobTitle} at {profile.Company}
          </p>
          <p>
            {formatDepartment(profile.Department)} · {profile.Industry} · Class of {profile.GradYear}
          </p>
          <p>{profile.Bio}</p>
          {!profile.MentorBadge ? <p>This alumnus is not currently open to new mentees.</p> : null}
        </Card>
        <Card>
          <h2>Personal statement</h2>
          {canRequest ? (
            <>
              <p>Tell the mentor what you hope to work on. A short note is enough (5–200 characters).</p>
              <form onSubmit={requestMentorship}>
                <ErrorNote error={error} />
                <textarea value={statement} onChange={(e) => setStatement(e.target.value)} required minLength={5} maxLength={200} />
                <div style={{ height: 8 }} />
                <button className="btn" disabled={!profile.MentorBadge}>
                  Send request
                </button>
              </form>
            </>
          ) : (
            <p className="muted">Only students can send mentorship requests. Sign in as a student to request this mentor.</p>
          )}
        </Card>
      </div>
    </>
  );
}
