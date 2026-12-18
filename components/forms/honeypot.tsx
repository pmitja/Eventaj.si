"use client";

import { useState } from "react";

/**
 * A field people never see or reach with Tab, sent to /api/send as `website`. Bots that fill every input
 * fill it too, and the server then drops the inquiry while answering as if it went through.
 */
export function useHoneypot() {
  const [website, setWebsite] = useState("");
  const field = (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Spletna stran
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
      </label>
    </div>
  );
  return { website, field };
}
