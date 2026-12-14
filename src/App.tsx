import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Category = "Pribadi" | "Pekerjaan" | "Belajar" | "Rumah" | "Lainnya";
type Priority = "Rendah" | "Sedang" | "Tinggi";
type StatusFilter = "Semua" | "Aktif" | "Selesai";

interface Note {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}

const STORAGE_KEY = "daftar-catatan-harian-v1";
const categories: Category[] = ["Pribadi", "Pekerjaan", "Belajar", "Rumah", "Lainnya"];
const priorities: Priority[] = ["Rendah", "Sedang", "Tinggi"];

function readNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Note[]) : [];
  } catch {
    return [];
  }
}

function todayString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function formatDate(value: string) {
  if (!value) return "Tanpa tenggat";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function App() {
  const [notes, setNotes] = useState<Note[]>(readNotes);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("Semua");
  const [categoryFilter, setCategoryFilter] = useState("Semua kategori");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("Pribadi");
  const [priority, setPriority] = useState<Priority>("Sedang");
  const [dueDate, setDueDate] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      setNotice("Penyimpanan browser penuh atau tidak tersedia. Ekspor data Anda bila diperlukan.");
    }
  }, [notes]);

  const completedCount = notes.filter((note) => note.completed).length;
  const activeCount = notes.length - completedCount;
  const overdueCount = notes.filter(
    (note) => !note.completed && note.dueDate && note.dueDate < todayString(),
  ).length;

  const visibleNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    return [...notes]
      .filter((note) => {
        const matchesQuery =
          !normalizedQuery ||
          note.title.toLocaleLowerCase("id").includes(normalizedQuery) ||
          note.description.toLocaleLowerCase("id").includes(normalizedQuery);
        const matchesStatus =
          status === "Semua" ||
          (status === "Aktif" && !note.completed) ||
          (status === "Selesai" && note.completed);
        const matchesCategory =
          categoryFilter === "Semua kategori" || note.category === categoryFilter;
        return matchesQuery && matchesStatus && matchesCategory;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [notes, query, status, categoryFilter]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("Pribadi");
    setPriority("Sedang");
    setDueDate("");
    setEditingId(null);
    setShowForm(false);
  }

  function openNewForm() {
    resetForm();
    setShowForm(true);
  }

  function openEditForm(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setDescription(note.description);
    setCategory(note.category);
    setPriority(note.priority);
    setDueDate(note.dueDate);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    if (editingId) {
      setNotes((current) =>
        current.map((note) =>
          note.id === editingId
            ? { ...note, title: cleanTitle, description: description.trim(), category, priority, dueDate }
            : note,
        ),
      );
      setNotice("Catatan berhasil diperbarui.");
    } else {
      const newNote: Note = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        description: description.trim(),
        category,
        priority,
        dueDate,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setNotes((current) => [newNote, ...current]);
      setNotice("Catatan baru berhasil ditambahkan.");
    }
    resetForm();
  }

  function toggleComplete(id: string) {
    setNotes((current) =>
      current.map((note) =>
        note.id === id ? { ...note, completed: !note.completed } : note,
      ),
    );
  }

  function deleteNote(id: string) {
    const target = notes.find((note) => note.id === id);
    if (!target || !window.confirm(`Hapus catatan "${target.title}"?`)) return;
    setNotes((current) => current.filter((note) => note.id !== id));
    setNotice("Catatan berhasil dihapus.");
  }

  function exportNotes() {
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `catatan-harian-${todayString()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Cadangan catatan berhasil diunduh.");
  }

  function clearCompleted() {
    if (completedCount === 0) return;
    if (!window.confirm(`Hapus ${completedCount} catatan yang sudah selesai?`)) return;
    setNotes((current) => current.filter((note) => !note.completed));
    setNotice("Catatan selesai berhasil dibersihkan.");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Catatan Harian Al-Khairaat, beranda">
          <img className="brand-logo" src="/logo-alkhairaat.webp" alt="Logo Al-Khairaat" />
          <span>ruang<span className="brand-light">catat</span></span>
        </a>
        <div className="topbar-right">
          <span className="local-indicator"><span /> Tersimpan di perangkat ini</span>
          <button className="button button-quiet export-button" onClick={exportNotes} type="button">
            <span aria-hidden="true">↓</span> Ekspor data
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">RUANG KERJA PRIBADI</p>
            <h1>Catatan harian<span className="title-period">.</span></h1>
            <p className="subtitle">Rapikan pikiran, susun prioritas, selesaikan satu per satu.</p>
          </div>
          <button className="button button-primary add-button" onClick={openNewForm} type="button">
            <span aria-hidden="true">＋</span> Catatan baru
          </button>
        </section>

        <section className="stats-grid" aria-label="Ringkasan catatan">
          <article className="stat-card stat-total">
            <div className="stat-icon">▤</div>
            <div><span className="stat-label">Semua catatan</span><strong>{notes.length}</strong></div>
            <span className="stat-caption">tersimpan</span>
          </article>
          <article className="stat-card stat-active">
            <div className="stat-icon">◷</div>
            <div><span className="stat-label">Sedang dikerjakan</span><strong>{activeCount}</strong></div>
            <span className="stat-caption">perlu perhatian</span>
          </article>
          <article className="stat-card stat-done">
            <div className="stat-icon">✓</div>
            <div><span className="stat-label">Sudah selesai</span><strong>{completedCount}</strong></div>
            <span className="stat-caption">pencapaian</span>
          </article>
          <article className="stat-card stat-late">
            <div className="stat-icon">!</div>
            <div><span className="stat-label">Melewati tenggat</span><strong>{overdueCount}</strong></div>
            <span className="stat-caption">perlu ditinjau</span>
          </article>
        </section>

        {notice && (
          <div className="notice" role="status">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Tutup pemberitahuan">×</button>
          </div>
        )}

        {showForm && (
          <section className="form-panel">
            <div className="form-heading">
              <div>
                <p className="eyebrow">{editingId ? "PERBARUI CATATAN" : "MULAI MENULIS"}</p>
                <h2>{editingId ? "Edit catatan" : "Catatan baru"}</h2>
              </div>
              <button className="icon-button" type="button" onClick={resetForm} aria-label="Tutup formulir">×</button>
            </div>
            <form onSubmit={saveNote}>
              <label className="field field-title">
                Judul catatan
                <input autoFocus maxLength={100} required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Apa yang ingin Anda lakukan?" />
              </label>
              <label className="field">
                Keterangan <span className="optional">(opsional)</span>
                <textarea rows={3} maxLength={1200} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tambahkan detail, ide, atau hal yang perlu diingat..." />
              </label>
              <div className="form-grid">
                <label className="field">
                  Kategori
                  <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
                    {categories.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="field">
                  Prioritas
                  <select value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                    {priorities.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="field">
                  Tenggat <span className="optional">(opsional)</span>
                  <input type="date" min="2000-01-01" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
                </label>
              </div>
              <div className="form-actions">
                <button className="button button-quiet" type="button" onClick={resetForm}>Batal</button>
                <button className="button button-primary" type="submit">{editingId ? "Simpan perubahan" : "Simpan catatan"}</button>
              </div>
            </form>
          </section>
        )}

        <section className="notes-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">DAFTAR ANDA</p>
              <h2>Semua catatan <span className="count-pill">{visibleNotes.length}</span></h2>
            </div>
            {completedCount > 0 && (
              <button className="text-button" type="button" onClick={clearCompleted}>Bersihkan yang selesai</button>
            )}
          </div>

          <div className="toolbar">
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul atau isi catatan..." aria-label="Cari catatan" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Hapus pencarian">×</button>}
            </label>
            <label className="filter-select">
              <span className="sr-only">Filter kategori</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option>Semua kategori</option>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>

          <div className="tabs" role="group" aria-label="Filter status">
            {(["Semua", "Aktif", "Selesai"] as StatusFilter[]).map((item) => (
              <button key={item} type="button" className={status === item ? "tab active" : "tab"} onClick={() => setStatus(item)}>
                {item}{item === "Aktif" ? ` (${activeCount})` : item === "Selesai" ? ` (${completedCount})` : ""}
              </button>
            ))}
          </div>

          {visibleNotes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-illustration"><span>✎</span></div>
              <h3>{notes.length === 0 ? "Belum ada catatan" : "Catatan tidak ditemukan"}</h3>
              <p>{notes.length === 0 ? "Mulai dari satu hal kecil yang ingin Anda ingat atau selesaikan hari ini." : "Coba ubah kata pencarian atau filter yang digunakan."}</p>
              {notes.length === 0 && <button className="button button-primary" type="button" onClick={openNewForm}>Buat catatan pertama</button>}
            </div>
          ) : (
            <div className="notes-grid">
              {visibleNotes.map((note) => {
                const overdue = !note.completed && note.dueDate && note.dueDate < todayString();
                return (
                  <article key={note.id} className={note.completed ? "note-card is-completed" : "note-card"}>
                    <div className="note-card-top">
                      <button
                        className={note.completed ? "check-button checked" : "check-button"}
                        type="button"
                        onClick={() => toggleComplete(note.id)}
                        aria-label={note.completed ? "Tandai belum selesai" : "Tandai selesai"}
                        title={note.completed ? "Tandai belum selesai" : "Tandai selesai"}
                      >{note.completed ? "✓" : ""}</button>
                      <span className={`priority priority-${note.priority.toLowerCase()}`}>{note.priority}</span>
                      <div className="note-actions">
                        <button className="icon-button" type="button" onClick={() => openEditForm(note)} aria-label={`Edit ${note.title}`} title="Edit">✎</button>
                        <button className="icon-button delete-action" type="button" onClick={() => deleteNote(note.id)} aria-label={`Hapus ${note.title}`} title="Hapus">×</button>
                      </div>
                    </div>
                    <h3>{note.title}</h3>
                    {note.description && <p className="note-description">{note.description}</p>}
                    <div className="note-card-bottom">
                      <span className="category-label">{note.category}</span>
                      <span className={overdue ? "due-date overdue" : "due-date"}>
                        <span aria-hidden="true">◷</span> {note.dueDate ? formatDate(note.dueDate) : "Tanpa tenggat"}
                      </span>
                    </div>
                    {note.completed && <span className="completed-stamp">SELESAI</span>}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="page-footer">
          <span>Ruangcatat · Sederhana, tertata, dan milik Anda.</span>
          <span>Data tersimpan secara lokal di browser.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
