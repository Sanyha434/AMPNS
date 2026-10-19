"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Card, DepartmentSelect, ErrorNote, Field, PageHead, useToast } from "@/components/ui";
import { canonicalDepartment } from "@/lib/departments";

function toLocalInput(value: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 16).replace(" ", "T");
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    department: "CS",
    capacity: 80,
    venueDetails: "",
  });

  useEffect(() => {
    api<{ event: any }>(`/api/events/${params.id}`)
      .then((d) => {
        const e = d.event;
        setForm({
          title: e.Title,
          description: e.Description || "",
          eventDate: toLocalInput(e.EventDate),
          department: canonicalDepartment(e.Department) || e.Department || "CS",
          capacity: e.Capacity,
          venueDetails: e.VenueDetails || "",
        });
      })
      .catch((err: any) => setError(err.message));
  }, [params.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api(`/api/events/${params.id}`, { method: "PUT", body: JSON.stringify(form) });
      toast.show("Event updated.");
      router.push("/events");
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead kicker="Events" title="Edit event" />
      <Card>
        <form onSubmit={submit}>
          <ErrorNote error={error} />
          <Field label="Title">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </Field>
          <Field label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="row-2">
            <Field label="Date and time">
              <input type="datetime-local" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required />
            </Field>
            <Field label="Capacity">
              <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            </Field>
          </div>
          <div className="row-2">
            <Field label="Department">
              <DepartmentSelect value={form.department} onChange={(department) => setForm({ ...form, department })} />
            </Field>
            <Field label="Venue">
              <input value={form.venueDetails} onChange={(e) => setForm({ ...form, venueDetails: e.target.value })} />
            </Field>
          </div>
          <button className="btn">Save changes</button>
        </form>
      </Card>
    </>
  );
}
