"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, DepartmentSelect, ErrorNote, Field, PageHead, useToast } from "@/components/ui";

export default function NewEventPage() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    department: "CS",
    capacity: 80,
    venueDetails: "CS Auditorium, USP Multan",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/events", { method: "POST", body: JSON.stringify(form) });
      toast.show("Event published. Department members were notified.");
      router.push("/events");
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead kicker="Events" title="Create event" />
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
          <button className="btn">Publish event</button>
        </form>
      </Card>
    </>
  );
}
