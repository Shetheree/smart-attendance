import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

export default function Subjects() {
  const { sem, section } = useParams();
  const sec = section || "A";
  const nav = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [subjectName, setSubjectName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchSubjects = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `http://localhost:5000/api/subjects/${sem}/${sec}`
      );
      setSubjects(res.data || []);
    } catch (err) {
      setError("Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sem, sec]);

  const addSubject = async () => {
    const name = subjectName.trim();
    if (!name) return;
    setError("");
    setLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/subjects/${sem}/${sec}`, {
        subjectName: name,
      });
      setSubjectName("");
      await fetchSubjects();
    } catch (err) {
      setError(err?.response?.data?.message || "Could not add subject.");
    } finally {
      setLoading(false);
    }
  };

  const deleteSubject = async subject => {
    setError("");
    setLoading(true);
    try {
      await axios.delete(
        `http://localhost:5000/api/subjects/${sem}/${sec}/${encodeURIComponent(
          subject
        )}`
      );
      await fetchSubjects();
    } catch (err) {
      setError(err?.response?.data?.message || "Could not delete subject.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container semester-sections-container">
      <h2>Subjects</h2>
      <p style={{ fontSize: 14, color: "#555", marginTop: -8, marginBottom: 12 }}>
        Semester {sem} · Section {sec}
      </p>

      <div className="attendance-add-section" style={{ width: "100%" }}>
        <label>Add subject</label>
        <div className="attendance-add-row">
          <input
            placeholder="e.g. Maths"
            value={subjectName}
            onChange={e => setSubjectName(e.target.value)}
          />
          <button type="button" onClick={addSubject} disabled={loading}>
            Add
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>

      {loading && <p>Loading...</p>}

      {!loading && subjects.length === 0 && (
        <p style={{ fontSize: 14, color: "#555" }}>
          No subjects yet. Add one above.
        </p>
      )}

      {!loading && subjects.length > 0 && (
        <div className="subject-cards-stack">
          {subjects.map(s => (
            <div key={s._id} className="semester-block">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div>
                  <div className="semester-label" style={{ marginBottom: 0 }}>
                    {s.subjectName}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    style={{ width: "auto", paddingInline: 14 }}
                    onClick={() =>
                      nav(`/attendance/${sem}/${sec}/${encodeURIComponent(s.subjectName)}`)
                    }
                  >
                    Attendance
                  </button>
                  <button
                    type="button"
                    style={{
                      width: "auto",
                      paddingInline: 12,
                      background: "#e53e3e",
                    }}
                    onClick={() => deleteSubject(s.subjectName)}
                    disabled={loading}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

