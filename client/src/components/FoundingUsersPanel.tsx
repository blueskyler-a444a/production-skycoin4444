/**
 * Founding-users panel wired to `foundingUsers.*` where safe.
 * Validation/preview only: stores no personal data, promises no spot,
 * and says so plainly. Real signup waits for staging + counsel terms.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { SkyButton, SkyCard } from "./SkyPrimitives";
import { TrustLabel } from "./Wave1Screens";
import { foundingPanelState } from "@shared/next-sprint";

const INTERESTS = ["chess", "ai", "business", "school", "community", "creator"] as const;

export function FoundingUsersPanel() {
  const overview = trpc.foundingUsers.overview.useQuery();
  const [handle, setHandle] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const local = foundingPanelState({ handle, interests: picked });
  const serverCheck = trpc.foundingUsers.validateWaitlist.useQuery(
    { handle: handle.trim(), interests: picked, joinedDay: 0, consentToContact: false },
    { enabled: checked && handle.trim().length > 0 },
  );

  const toggle = (interest: string) => {
    setChecked(false);
    setPicked((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest].slice(0, 8),
    );
  };

  return (
    <SkyCard label="Founding users preview">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0 }}>Founding users</h2>
        <TrustLabel />
      </header>
      <p>
        Preview how founding signup will feel. Use a pseudonym handle only — never an email or
        phone number here. Nothing you type is stored, and no spot is promised.
      </p>

      {overview.isLoading && <p role="status">Loading founding waves…</p>}
      {overview.isError && (
        <p role="alert">
          Founding waves could not load.{" "}
          <button type="button" onClick={() => { void overview.refetch(); }} style={{ minHeight: 44 }}>
            Retry
          </button>
        </p>
      )}
      {overview.data && (
        <>
          <ul aria-label="Founding waves" style={{ display: "grid", gap: 6, paddingLeft: 18 }}>
            {overview.data.waves.map((wave) => (
              <li key={wave.wave}>
                Wave {wave.wave}: up to {wave.capacity} founding users, opens day {wave.opensAtDay} of staging
              </li>
            ))}
          </ul>
          <p>{overview.data.honestStatus}</p>
        </>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
        }}
        style={{ display: "grid", gap: 12, marginTop: 12 }}
      >
        <label htmlFor="founding-handle" style={{ display: "grid", gap: 6 }}>
          Pseudonym handle
          <input
            id="founding-handle"
            name="handle"
            autoComplete="off"
            inputMode="text"
            maxLength={30}
            value={handle}
            onChange={(event) => {
              setHandle(event.target.value);
              setChecked(false);
            }}
            aria-describedby="founding-handle-help founding-handle-result"
            style={{ minHeight: 44, borderRadius: 12, padding: "10px 12px", fontSize: 16 }}
          />
        </label>
        <p id="founding-handle-help" style={{ margin: 0 }}>
          3–30 characters: letters, numbers, - or _. Preview only, not stored.
        </p>
        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend>Interests (optional)</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {INTERESTS.map((interest) => (
              <button
                key={interest}
                type="button"
                aria-pressed={picked.includes(interest)}
                onClick={() => toggle(interest)}
                style={{
                  minHeight: 44,
                  minWidth: 44,
                  borderRadius: 999,
                  padding: "10px 16px",
                  cursor: "pointer",
                  fontWeight: picked.includes(interest) ? 700 : 500,
                }}
                className="focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                {interest}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <SkyButton onClick={() => setChecked(true)}>Preview my handle</SkyButton>
        </div>
        <div id="founding-handle-result" aria-live="polite">
          {checked && handle.trim().length > 0 && (
            <>
              <p role={local.ready ? "status" : "alert"}>{local.message}</p>
              {local.errors.length > 0 && (
                <ul>
                  {local.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              {serverCheck.isLoading && <p role="status">Checking with the server…</p>}
              {serverCheck.data && (
                <p>
                  Server check: {serverCheck.data.errors.length === 0 ? "valid" : serverCheck.data.errors.join("; ")}
                  {" "}· stored: no · simulation
                </p>
              )}
            </>
          )}
        </div>
      </form>
    </SkyCard>
  );
}
