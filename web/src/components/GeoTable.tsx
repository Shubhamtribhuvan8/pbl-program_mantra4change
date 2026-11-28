import { bandClass, pct } from "@/lib/format";
import type { GeographyRow } from "@/lib/types";

export default function GeoTable({ rows }: { rows: GeographyRow[] }) {
  if (rows.length === 0) {
    return <p className="note">No geographies in this group for the current filter.</p>;
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Geography</th>
            <th>Schools</th>
            <th>Participation</th>
            <th>Evidence</th>
            <th>Attendance</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.level}-${row.district}-${row.name}`}>
              <td>
                {row.name}
                <span className="reason">{row.reason}</span>
              </td>
              <td>{row.schoolCount.toLocaleString("en-US")}</td>
              <td>
                {pct(row.participationRate)} <span className={bandClass(row.participationBand)}>{row.participationBand}</span>
              </td>
              <td>
                {pct(row.evidenceRate)} <span className={bandClass(row.evidenceBand)}>{row.evidenceBand}</span>
              </td>
              <td>
                {pct(row.attendanceRate)} <span className={bandClass(row.attendanceBand)}>{row.attendanceBand}</span>
              </td>
              <td><span className={bandClass(row.overallBand)}>{row.overallBand}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
