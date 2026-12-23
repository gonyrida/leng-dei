"use client";

import { useEffect, useState } from "react";
import { Check, Mail, Trash2 } from "lucide-react";

type Inquiry = { id: string; name: string; email: string; interest: string | null; message: string; status: string; createdAt: string };

export function InquiryManager() {
  const [rows, setRows] = useState<Inquiry[]>([]);
  const [selected, setSelected] = useState<Inquiry | null>(null);
  useEffect(() => { fetch("/api/admin/inquiries").then((response) => response.ok ? response.json() : []).then(setRows); }, []);
  async function changeStatus(row: Inquiry, status: string) {
    const response = await fetch("/api/admin/inquiries", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: row.id, status }) });
    if (response.ok) setRows((current) => current.map((item) => item.id === row.id ? { ...item, status } : item));
  }
  async function remove(row: Inquiry) {
    if (!window.confirm(`Delete the inquiry from ${row.name}?`)) return;
    const response = await fetch(`/api/admin/inquiries/${row.id}`, { method: "DELETE" });
    if (response.ok) { setRows((current) => current.filter((item) => item.id !== row.id)); if (selected?.id === row.id) setSelected(null); }
  }
  return <><div className="admin-page-heading"><div><p className="eyebrow">INBOX</p><h1>Inquiries</h1><p>Messages submitted through the public contact form.</p></div><span className="inquiry-count">{rows.filter((row) => row.status === "unread").length} unread</span></div><div className="inquiry-layout"><section className="inquiry-list">{rows.length ? rows.map((row) => <button className={`inquiry-row ${selected?.id === row.id ? "selected" : ""} ${row.status === "unread" ? "unread" : ""}`} type="button" key={row.id} onClick={() => { setSelected(row); if (row.status === "unread") changeStatus(row, "read"); }}><span className="inquiry-dot" /><span className="inquiry-row-copy"><strong>{row.name}</strong><small>{row.email}</small><span>{row.message}</span></span><time>{new Date(row.createdAt).toLocaleDateString()}</time></button>) : <div className="empty-admin"><Mail size={20} /><p>New messages will appear here.</p></div>}</section>{selected && <aside className="inquiry-detail"><div className="inquiry-detail-actions"><span className={`status-pill ${selected.status}`}>{selected.status.replace("_", " ")}</span><button type="button" onClick={() => remove(selected)} aria-label="Delete inquiry"><Trash2 size={16} /></button></div><p className="eyebrow">MESSAGE DETAILS</p><h2>{selected.name}</h2><a href={`mailto:${selected.email}`}>{selected.email}</a>{selected.interest && <p className="inquiry-interest">Interested in · {selected.interest}</p>}<p className="inquiry-message">{selected.message}</p><label>Update status<select value={selected.status} onChange={(event) => { changeStatus(selected, event.target.value); setSelected({ ...selected, status: event.target.value }); }}><option value="unread">Unread</option><option value="read">Read</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></label><a className="button button-forest" href={`mailto:${selected.email}?subject=${encodeURIComponent("Leng Dei inquiry")}`}><Check size={16} />Reply by email</a></aside>}</div></>;
}