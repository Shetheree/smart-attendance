import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

function Summary() {
  const { sem, section, subject } = useParams();
  const nav = useNavigate();
  const sec = section || "A";
  const subj = subject || "General";
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalStudents = data.length;
  const averagePercent =
    totalStudents === 0
      ? 0
      : data.reduce((acc, s) => {
          if (!s.totalClasses) return acc;
          return acc + (s.attendedClasses / s.totalClasses) * 100;
        }, 0) / totalStudents;

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await axios.get(
          `http://localhost:5000/api/attendance/${sem}/${sec}/${encodeURIComponent(
            subj
          )}`
        );
        setData(res.data || []);
      } catch (err) {
        setError("Failed to load summary.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [sem, section]);

  return (
    <div className="container summary-container">
      <p
        className="link"
        style={{ margin: 0, marginBottom: 8, fontSize: 13, textAlign: "left" }}
        onClick={() => nav(`/subjects/${sem}/${sec}`)}
      >
        ← Back to Subjects
      </p>

      <div className="summary-hero">
        <h2>Attendance Summary</h2>
        <p>
          Semester {sem} · Section {sec} · {subj}
        </p>
      </div>

      {!loading && !error && (
        <div className="summary-stats">
          <div className="summary-stat-card">
            <span>Students</span>
            <strong>{totalStudents}</strong>
          </div>
          <div className="summary-stat-card">
            <span>Average Attendance</span>
            <strong>{averagePercent.toFixed(2)}%</strong>
          </div>
        </div>
      )}

      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && data.length === 0 && (
        <p className="summary-empty">No attendance data for this class yet.</p>
      )}

      {!loading && !error && data.length > 0 && (
        <div className="summary-list">
          {data.map(s => {
            const percent =
              s.totalClasses === 0
                ? 0
                : (s.attendedClasses / s.totalClasses) * 100;
            const statusClass =
              percent >= 75 ? "good" : percent >= 50 ? "medium" : "low";

            return (
              <div key={s._id} className="summary-row-card">
                <div className="summary-row-top">
                  <div className="summary-student-name">{s.studentName}</div>
                  <span className={`summary-pill ${statusClass}`}>
                    {percent.toFixed(2)}%
                  </span>
                </div>
                <div className="summary-row-meta">
                  Attended <strong>{s.attendedClasses}</strong> out of{" "}
                  <strong>{s.totalClasses}</strong> classes
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Summary;
