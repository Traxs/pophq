import { useState } from "react";
import type { EventDetail, EventKind, EventMember } from "../api";
import { latestKnown, sortForBreakdown, sortFoundryMembers, totalsOf, valueOf, type FoundrySort } from "../eventBreakdown";
import { compact, full, relativeDay } from "../format";
import { isReportOverdue } from "../rules";
import { EventResponseStatus } from "./EventResponseStatus";
import { PlayerIdentityLabel } from "./PlayerIdentityLabel";
import { SortHeader } from "./SortHeader";

/**
 * One answer group as a table, ordered by alliance rank and then the relevant event strength.
 * A Foundry list also shows total power and can be sorted by either number.
 */
export function EventBreakdownTable({
  members,
  pending,
  kind,
  sessions,
}: {
  members: EventMember[];
  pending: boolean;
  kind: EventKind;
  sessions: EventDetail["sessions"];
}) {
  // Foundry uses Foundry strength; Canyon and the other event types use city power. Within each
  // alliance rank, the table sorts by the same metric it shows.
  const foundry = kind === "foundry";
  const metric = foundry ? "foundry" : "power";
  const [sort, setSort] = useState<FoundrySort>("rank");
  const rows = foundry ? sortFoundryMembers(members, sort) : sortForBreakdown(members, metric);
  const totals = totalsOf(rows, metric);
  const powerTotals = totalsOf(rows, "power");

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Member</th>
              {foundry ? (
                <SortHeader label="Rank" active={sort === "rank"} onSort={() => setSort("rank")} />
              ) : (
                <th scope="col">Rank</th>
              )}
              <th scope="col">Response</th>
              {foundry ? (
                <>
                  <SortHeader label="Foundry" className="num" active={sort === "foundry"} onSort={() => setSort("foundry")} />
                  <SortHeader label="Total power" className="num" active={sort === "power"} onSort={() => setSort("power")} />
                </>
              ) : (
                <th scope="col" className="num">
                  Power
                </th>
              )}
              <th scope="col" className="num">
                Attendance
              </th>
              {/* People who answered are judged on when; people who did not, on whether they are
                  around at all. */}
              <th scope="col">{pending ? "Last report" : "Answered"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => {
              const attendance = latestKnown(m.attendanceTrend);
              return (
                <tr key={m.playerId}>
                  <td><PlayerIdentityLabel name={m.name} playerId={m.playerId} /></td>
                  <td className="muted">{m.rank ?? "–"}</td>
                  <td><EventResponseStatus member={m} sessions={sessions} /></td>
                  <td className="num">{valueOf(m, metric) === null ? "–" : full(valueOf(m, metric)!)}</td>
                  {foundry && <td className="num">{m.power === null ? "–" : compact(m.power)}</td>}
                  <td className="num">{attendance === undefined ? "–" : `${Math.round(attendance * 100)}%`}</td>
                  <td className={pending && isReportOverdue(m.lastReportAt) ? "delta-down" : undefined}>
                    {pending
                      ? m.lastReportAt
                        ? relativeDay(m.lastReportAt)
                        : "never"
                      : m.answeredAt
                        ? relativeDay(m.answeredAt)
                        : "–"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        {totals.people} {totals.people === 1 ? "person" : "people"} · {compact(totals.strength)}{" "}
        {foundry ? "Foundry strength" : "power"}
        {totals.missing > 0 && ` · ${totals.missing} never reported it`}
        {foundry && ` · ${compact(powerTotals.strength)} total power`}
        {foundry && powerTotals.missing > 0 && ` · ${powerTotals.missing} never reported it`}
      </p>
    </>
  );
}
