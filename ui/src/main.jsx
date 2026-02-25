import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Badge } from "@openai/apps-sdk-ui/components/Badge";
import { Calendar } from "@openai/apps-sdk-ui/components/Icon";
import "./main.css";

function readOutput() {
  const data = window?.openai?.toolOutput ?? {};
  return {
    year: data.year ?? new Date().getFullYear(),
    dayOfYear: data.dayOfYear ?? 1,
    totalDays: data.totalDays ?? 365,
    daysRemaining: data.daysRemaining ?? 364,
    elapsedPercent: Number(data.elapsedPercent ?? 0)
  };
}

function YearProgressCard() {
  const [data, setData] = useState(readOutput);

  useEffect(() => {
    const onSetGlobals = event => {
      const next = event?.detail?.globals?.toolOutput;
      if (next) {
        setData(prev => ({
          year: next.year ?? prev.year,
          dayOfYear: next.dayOfYear ?? prev.dayOfYear,
          totalDays: next.totalDays ?? prev.totalDays,
          daysRemaining: next.daysRemaining ?? prev.daysRemaining,
          elapsedPercent: Number(next.elapsedPercent ?? prev.elapsedPercent)
        }));
      }
    };

    window.addEventListener("openai:set_globals", onSetGlobals);
    return () => window.removeEventListener("openai:set_globals", onSetGlobals);
  }, []);

  const prettyPct = useMemo(() => `${data.elapsedPercent.toFixed(2)}%`, [data.elapsedPercent]);

  return (
    <div className="yp-shell">
      <div className="yp-card">
        <div className="yp-top">
          <div>
            <h2 className="yp-title">Year Progress {data.year}</h2>
            <p className="yp-sub">Live snapshot from your MCP server</p>
          </div>
          <Badge color="success">{prettyPct}</Badge>
        </div>

        <div className="yp-rail" aria-label="Year progress bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(data.elapsedPercent)}>
          <div className="yp-fill" style={{ "--progress": data.elapsedPercent }} />
        </div>

        <div className="yp-grid">
          <div className="yp-stat">
            <div className="yp-stat-label">Day Of Year</div>
            <div className="yp-stat-value">{data.dayOfYear}</div>
          </div>
          <div className="yp-stat">
            <div className="yp-stat-label">Days Remaining</div>
            <div className="yp-stat-value">{data.daysRemaining}</div>
          </div>
          <div className="yp-stat">
            <div className="yp-stat-label">Total Days</div>
            <div className="yp-stat-value">
              <Calendar /> {data.totalDays}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<YearProgressCard />);
