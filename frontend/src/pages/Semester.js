import { useNavigate } from "react-router-dom";

const SECTIONS = ["A", "B", "C", "D", "E", "F"];
const SEMESTERS = [1, 2, 3, 4, 5, 6];

export default function Semester() {
  const nav = useNavigate();

  return (
    <div className="container semester-sections-container">
      <h2>Select Semester & Section</h2>
      <p style={{ fontSize: 14, color: "#555", marginTop: -8, marginBottom: 16 }}>
        Choose a semester and section to manage attendance.
      </p>
      <div className="semester-sections-grid">
        {SEMESTERS.map(sem => (
          <div key={sem} className="semester-block">
            <div className="semester-label">Semester {sem}</div>
            <div className="section-buttons">
              {SECTIONS.map(sec => (
                <button
                  key={sec}
                  onClick={() => nav(`/subjects/${sem}/${sec}`)}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
