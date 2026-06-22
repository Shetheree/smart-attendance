import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import * as XLSX from "xlsx";

export default function Attendance() {
  const { sem, section, subject } = useParams();
  const nav = useNavigate();
  const sec = section || "A";
  const subj = subject || "General";
  const subjectEncoded = encodeURIComponent(subj);

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [newStudent, setNewStudent] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [availableDates, setAvailableDates] = useState([]);
  const [loadingDate, setLoadingDate] = useState(false);
  const [loadedDate, setLoadedDate] = useState("");
  const [absentList, setAbsentList] = useState([]);
  const [uploadDragOver, setUploadDragOver] = useState(false);
  const [uploadingStudents, setUploadingStudents] = useState(false);

  const refreshFromBackend = async () => {
    setLoading(true);
    setError("");
    try {
      const [studentsRes, aggRes, datesRes] = await Promise.all([
        axios.get(
          `http://localhost:5000/api/subjects/${sem}/${sec}/${subjectEncoded}/students`
        ),
        axios.get(
          `http://localhost:5000/api/attendance/${sem}/${sec}/${subjectEncoded}`
        ),
        axios.get(
          `http://localhost:5000/api/attendance/dates/${sem}/${sec}/${subjectEncoded}`
        ),
      ]);

      const names = studentsRes.data?.students || [];
      const dbData = aggRes.data || [];
      const dates = datesRes.data?.dates || [];

      const uniqueNames = Array.from(
        new Set(names.length ? names : dbData.map(d => d.studentName).filter(Boolean))
      );

      const nextStudents = uniqueNames.map(n => {
        const match = dbData.find(d => d.studentName === n);
        return {
          name: n,
          present: false,
          attended: match?.attendedClasses ?? 0,
          total: match?.totalClasses ?? 0,
        };
      });

      setStudents(nextStudents);
      setAvailableDates(dates);
      setLoadedDate("");
      setAbsentList([]);
    } catch (err) {
      setError("Failed to load subject attendance.");
      setStudents([]);
      setAvailableDates([]);
      setLoadedDate("");
      setAbsentList([]);
    } finally {
      setLoading(false);
    }
  };

  // Load existing attendance for selected subject
  useEffect(() => {
    refreshFromBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sem, sec, subjectEncoded]);

  const markAttendance = async () => {
    setError("");
    try {
      setSaving(true);
      if (!selectedDate) {
        setError("Please select a date.");
        setSaving(false);
        return;
      }

      // Remember absent list before refresh resets UI
      const absentAfterSave = students.filter(s => !s.present).map(s => s.name);

      // Persist this DATE to backend (upsert per-student session)
      await Promise.all(
        students.map(s =>
          axios.post("http://localhost:5000/api/attendance/mark", {
            studentName: s.name,
            semester: Number(sem),
            section: sec,
            subject: subj,
            present: s.present,
            date: selectedDate,
          })
        )
      );

      // Sync subject student list with current UI
      await axios.post(
        `http://localhost:5000/api/subjects/${sem}/${sec}/${subjectEncoded}/students`,
        { students: students.map(s => s.name), mode: "replace" }
      );

      await refreshFromBackend();

      setLoadedDate(selectedDate);
      setAbsentList(absentAfterSave);

      alert(`Attendance saved for ${selectedDate}`);
    } catch (err) {
      setError("Failed to save attendance. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const loadAttendanceForDate = async (dateStr) => {
    setError("");
    try {
      setLoadingDate(true);
      const res = await axios.get(
        `http://localhost:5000/api/attendance/date/${sem}/${sec}/${subjectEncoded}/${dateStr}`
      );
      const list = res.data?.students || [];
      const presentSet = new Set(
        list.filter(s => s.present).map(s => s.studentName)
      );

      setLoadedDate(res.data?.date || dateStr);
      setStudents(prev => {
        const updated = prev.map(s => ({
          ...s,
          present: presentSet.has(s.name),
        }));
        setAbsentList(updated.filter(s => !s.present).map(s => s.name));
        return updated;
      });
    } catch (err) {
      setError("Failed to load that date.");
    } finally {
      setLoadingDate(false);
    }
  };

  const handleAddStudent = () => {
    const trimmed = newStudent.trim();
    if (!trimmed) return;
    if (students.some(s => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setError("Student already exists in the list.");
      return;
    }
    setStudents([
      ...students,
      { name: trimmed, present: false, attended: 0, total: 0 },
    ]);
    setNewStudent("");
    setError("");
  };

  const handleRemoveStudent = index => {
    const copy = [...students];
    copy.splice(index, 1);
    setStudents(copy);
  };

  const startEdit = (index) => {
    setEditingIndex(index);
    setEditingName(students[index].name);
  };

  const saveEdit = () => {
    if (editingIndex === null) return;
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError("Name cannot be empty.");
      return;
    }
    const exists = students.some(
      (s, i) => i !== editingIndex && s.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setError("A student with this name already exists.");
      return;
    }
    const copy = [...students];
    copy[editingIndex] = { ...copy[editingIndex], name: trimmed };
    setStudents(copy);
    setEditingIndex(null);
    setEditingName("");
    setError("");
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditingName("");
    setError("");
  };

  const normalizeNameList = list => {
    if (!Array.isArray(list)) return [];
    const out = [];
    const seen = new Set();
    for (const v of list) {
      const name = typeof v === "string" ? v.trim() : String(v || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(name);
    }
    return out;
  };

  const parseNamesFromExcelFile = file => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const firstSheet = workbook.SheetNames[0];
          const sheet = workbook.Sheets[firstSheet];
          const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
          if (!rows || rows.length === 0) return resolve([]);

          const headers = Object.keys(rows[0] || {});
          const lowerHeaders = headers.map(h => h.toLowerCase());

          // Try common header names first
          let nameKey = headers[0];
          const possible =
            headers.find(h => h.toLowerCase() === "name") ||
            headers.find(h => h.toLowerCase() === "studentname") ||
            headers.find(h => h.toLowerCase() === "student name") ||
            headers.find(h => h.toLowerCase().includes("name")) ||
            headers.find(h => h.toLowerCase().includes("student"));

          if (possible) nameKey = possible;

          const extracted = rows
            .map(r => r[nameKey])
            .filter(Boolean);

          resolve(normalizeNameList(extracted));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const handleExcelUpload = async file => {
    if (!file) return;
    setError("");
    setUploadingStudents(true);
    setUploadDragOver(false);
    try {
      const names = await parseNamesFromExcelFile(file);
      if (!names.length) {
        setError("No student names found in the Excel file. Put names in the first column.");
        return;
      }

      await axios.post(
        `http://localhost:5000/api/subjects/${sem}/${sec}/${subjectEncoded}/students`,
        { students: names, mode: "replace" }
      );

      await refreshFromBackend();
      alert(`Uploaded ${names.length} students.`);
    } catch (err) {
      setError("Failed to upload Excel. Please try again.");
    } finally {
      setUploadingStudents(false);
    }
  };

  return (
    <div className="container attendance-container">
      <div className="attendance-header">
        <div>
          <p
            className="link"
            style={{ margin: 0, marginBottom: 4, fontSize: 13 }}
            onClick={() => nav(`/subjects/${sem}/${sec}`)}
          >
            ← Back to Subjects
          </p>
          <h2>
            Semester {sem} · Section {sec} · {subj}
          </h2>
          <span className="badge">
            {students.length} student{students.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {loading && <p>Loading existing attendance...</p>}
      {error && <p className="error">{error}</p>}

      <div className="attendance-add-section">
        <label>Attendance date (edit any day)</label>
        <div className="attendance-add-row">
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
          />
          <button
            type="button"
            onClick={() => loadAttendanceForDate(selectedDate)}
            disabled={loadingDate}
          >
            {loadingDate ? "Loading..." : "Load date"}
          </button>
        </div>
        {availableDates.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#555" }}>Quick open:</span>
              {availableDates.slice(0, 6).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    loadAttendanceForDate(d);
                  }}
                  style={{ width: "auto", padding: "6px 10px", fontSize: 12, margin: 0 }}
                >
                  {d}
                </button>
              ))}
            </div>
            <p style={{ margin: "8px 0 0", fontSize: 12, color: "#555" }}>
              Saved dates: {availableDates.length}
            </p>
          </div>
        )}
        {loadedDate && (
          <div style={{ marginTop: 12, fontSize: 13, color: "#333" }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              Absent on {loadedDate} ({absentList.length})
            </div>
            {absentList.length === 0 ? (
              <div style={{ color: "#2ecc71", fontWeight: 600 }}>No one was absent.</div>
            ) : (
              <div style={{ lineHeight: 1.6 }}>
                {absentList.join(", ")}
              </div>
            )}
          </div>
        )}
      </div>

      {!loading && students.length === 0 && (
        <div className="attendance-add-section attendance-upload">
          <label>Upload students (Excel) - first time setup</label>

          <div
            className={`upload-dropzone ${uploadDragOver ? "dragOver" : ""}`}
            onDragOver={e => {
              e.preventDefault();
              setUploadDragOver(true);
            }}
            onDragLeave={() => setUploadDragOver(false)}
            onDrop={e => {
              e.preventDefault();
              const file = e.dataTransfer.files && e.dataTransfer.files[0];
              setUploadDragOver(false);
              handleExcelUpload(file);
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6 }}>
              Drag & drop Excel here
            </div>
            <div style={{ fontSize: 13, color: "#555" }}>
              First column should contain student names (e.g. Name / Student Name).
            </div>
            <div style={{ marginTop: 12 }}>
              <input
                type="file"
                accept=".xlsx,.xls"
                disabled={uploadingStudents}
                onChange={e => handleExcelUpload(e.target.files?.[0])}
              />
            </div>
            {uploadingStudents && <p style={{ marginTop: 10 }}>Uploading...</p>}
          </div>
        </div>
      )}

      <div className="attendance-add-section">
        <label>Add new student</label>
        <div className="attendance-add-row">
          <input
            placeholder="Enter student name (e.g. John Doe)"
            value={newStudent}
            onChange={e => setNewStudent(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddStudent();
              }
            }}
          />
          <button type="button" onClick={handleAddStudent}>
            Add
          </button>
        </div>
      </div>

      <table className="attendance-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Present</th>
            <th>Attended</th>
            <th>Total</th>
            <th>%</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s, i) => (
            <tr key={i}>
              <td className="name-cell">
                {editingIndex === i ? (
                  <span className="edit-inline">
                    <input
                      value={editingName}
                      onChange={e => setEditingName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === "Enter") saveEdit();
                        if (e.key === "Escape") cancelEdit();
                      }}
                      autoFocus
                      className="edit-input"
                    />
                    <button type="button" onClick={saveEdit} className="btn-save">Save</button>
                    <button type="button" onClick={cancelEdit} className="btn-cancel">Cancel</button>
                  </span>
                ) : (
                  <>
                    {s.name}
                    <button
                      type="button"
                      onClick={() => startEdit(i)}
                      className="btn-edit"
                      title="Edit name"
                    >
                      ✏️
                    </button>
                  </>
                )}
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={s.present}
                  onChange={() => {
                    const copy = [...students];
                    copy[i].present = !copy[i].present;
                    setStudents(copy);
                  }}
                />
              </td>
              <td>{s.attended}</td>
              <td>{s.total}</td>
              <td>
                {s.total === 0 ? 0 : Math.round((s.attended / s.total) * 100)}%
              </td>
              <td>
                {editingIndex !== i && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStudent(i)}
                    className="btn-remove"
                  >
                    Remove
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: "16px", display: "flex", gap: "12px" }}>
        <button onClick={markAttendance} disabled={saving}>
          {saving ? "Saving..." : "Save Attendance For Selected Date"}
        </button>
        <button
          onClick={() =>
            nav(`/summary/${sem}/${sec}/${subjectEncoded}`)
          }
        >
          View Summary
        </button>
      </div>
    </div>
  );
}
