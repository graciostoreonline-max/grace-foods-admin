"use client";
import { useState, useEffect, useCallback, ReactNode } from "react";
import { authFetch } from "@/lib/authFetch";

/* ================= TYPES ================= */
type Subcategory = {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
};

type FieldProps = { label: string; children: ReactNode };
type HeaderProps = { title: string; sub: string; onAdd: () => void };

/* ================= COMPONENT ================= */
export default function SubCategoryComponent() {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

  /* ── Fetch ── */
  const fetchSubcategories = useCallback(async () => {
    try {
      const res = await fetch(`${api}/subcategory`);
      const data = await res.json();
      if (data.subcategories) setSubcategories(data.subcategories);
    } catch (e) {
      console.error("Failed to fetch subcategories:", e);
    }
  }, [api]);

  useEffect(() => {
    fetchSubcategories();
  }, [fetchSubcategories]);

  /* ── Open modals ── */
  const openAdd = () => {
    setEditId(null);
    setName("");
    setDescription("");
    setError("");
    setShowModal(true);
  };

  const openEdit = (sub: Subcategory) => {
    setEditId(sub._id);
    setName(sub.name);
    setDescription(sub.description || "");
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setName("");
    setDescription("");
    setError("");
  };

  /* ── Save (Add or Edit) ── */
  const save = async () => {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError("");

    try {
      let res: Response;

      if (editId) {
        // PUT /api/subcategory/:id
        res = await authFetch(`${api}/subcategory/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description }),
        });
      } else {
        // POST /api/subcategory/add
        res = await authFetch(`${api}/subcategory/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description }),
        });
      }

      if (res.status === 401) {
        // authFetch already dispatched auth:expired — layout will redirect
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save.");
        return;
      }

      if (data.success) {
        if (editId) {
          setSubcategories((prev) =>
            prev.map((s) =>
              s._id === editId ? { ...s, name, description } : s
            )
          );
        } else {
          setSubcategories((prev) => [...prev, data.subcategory]);
        }
        closeModal();
      } else {
        setError(data.error || "Failed to save.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error. Is the backend running?");
    } finally {
      setSaving(false);
    }
  };

  /* ── Delete ── */
  const remove = async (id: string) => {
    if (!confirm("Delete this brand/subcategory?")) return;

    try {
      // DELETE /api/subcategory/delete/:id
      const res = await authFetch(`${api}/subcategory/delete/${id}`, {
        method: "DELETE",
      });

      if (res.status === 401) return;

      const data = await res.json();
      if (data.success) {
        setSubcategories((prev) => prev.filter((s) => s._id !== id));
      } else {
        alert(data.error || "Failed to delete.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error.");
    }
  };

  /* ── Render ── */
  return (
    <div style={{ width: "100%" }}>
      <style>{`
        .sc-card { background: #13131a; border: 1px solid #1e1e2e; border-radius: 12px; transition: border-color 0.18s; }
        .sc-card:hover { border-color: #2a2a40; }
        .btn-primary { background: #4b3121; color: #fff; border: none; border-radius: 8px; padding: 10px 20px; font-size: 13px; font-weight: 600; cursor: pointer; transition: background 0.15s; }
        .btn-primary:hover:not(:disabled) { background: #321f14; }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .btn-ghost { background: transparent; color: #555570; border: 1px solid #1e1e2e; border-radius: 8px; padding: 6px 12px; font-size: 12px; cursor: pointer; transition: all 0.15s; }
        .btn-ghost:hover { color: #ef4444; border-color: #ef444440; }
        .btn-edit { background: transparent; color: #d4af37; border: 1px solid #d4af3740; border-radius: 6px; padding: 5px 12px; font-size: 12px; cursor: pointer; transition: background 0.15s; }
        .btn-edit:hover { background: #d4af3720; }
        .sc-input { background: #0f0f13; border: 1px solid #1e1e2e; border-radius: 8px; color: #e8e8f0; font-size: 13px; padding: 10px 14px; width: 100%; outline: none; transition: border-color 0.15s; box-sizing: border-box; }
        .sc-input:focus { border-color: #4b3121; }
        .sc-overlay { position: fixed; inset: 0; background: #000000aa; display: flex; align-items: center; justify-content: center; z-index: 100; padding: 16px; }
        .sc-err { color: #ef4444; font-size: 12px; background: #ef444415; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; }
        @media (max-width: 640px) {
          .btn-primary { width: 100%; }
        }
      `}</style>

      {/* Header */}
      <PageHeader
        title="Brands"
        sub={`${subcategories.length} total`}
        onAdd={openAdd}
      />

      {/* Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(clamp(200px, 90vw, 260px), 1fr))",
          gap: "clamp(12px, 3vw, 16px)",
          marginTop: 24,
          width: "100%",
        }}
      >
        {subcategories.length === 0 && (
          <p style={{ color: "#44445a", fontSize: 13 }}>No brands yet.</p>
        )}
        {subcategories.map((sub) => (
          <div key={sub._id} className="sc-card" style={{ padding: "clamp(12px, 3vw, 20px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "clamp(12px, 2vw, 14px)", color: "#e8e8f0", wordBreak: "break-word" }}>
                  {sub.name}
                </div>
                {sub.description && (
                  <div style={{ fontSize: 11, color: "#44445a", marginTop: 4, wordBreak: "break-word" }}>
                    {sub.description}
                  </div>
                )}
              </div>
              <button className="btn-ghost" onClick={() => remove(sub._id)} style={{ flexShrink: 0 }}>
                ✕
              </button>
            </div>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #1e1e2e" }}>
              <button className="btn-edit" onClick={() => openEdit(sub)}>
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="sc-overlay" onClick={closeModal}>
          <div
            className="sc-card"
            style={{ width: "clamp(300px, 90vw, 440px)", padding: "clamp(16px, 4vw, 28px)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: "clamp(16px, 4vw, 18px)",
                fontWeight: 700,
                color: "#e8e8f0",
                marginBottom: 20,
              }}
            >
              {editId ? "Edit Brand" : "New Brand"}
            </div>

            {error && <div className="sc-err">{error}</div>}

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FieldLabel label="Brand Name">
                <input
                  className="sc-input"
                  value={name}
                  placeholder="e.g. Organic Valley"
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && save()}
                  autoFocus
                />
              </FieldLabel>

              <FieldLabel label="Description (optional)">
                <textarea
                  className="sc-input"
                  value={description}
                  placeholder="Short description..."
                  rows={2}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{ resize: "vertical" }}
                />
              </FieldLabel>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginTop: 24,
                justifyContent: "flex-end",
                flexWrap: "wrap",
              }}
            >
              <button className="btn-ghost" onClick={closeModal} style={{ minWidth: 80 }}>
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={save}
                disabled={saving}
                style={{ minWidth: 80 }}
              >
                {saving ? "Saving..." : editId ? "Save Changes" : "Add Brand"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Small helpers ── */
function FieldLabel({ label, children }: FieldProps) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 600, color: "#555570", marginBottom: 6 }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function PageHeader({ title, sub, onAdd }: HeaderProps) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        width: "100%",
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: "clamp(20px, 5vw, 26px)",
            fontWeight: 800,
            color: "#e8e8f0",
            margin: 0,
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: 13, color: "#44445a", margin: "4px 0 0 0" }}>{sub}</p>
      </div>
      <button className="btn-primary" onClick={onAdd}>
        + Add New
      </button>
    </div>
  );
}
