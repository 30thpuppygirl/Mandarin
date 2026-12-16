export type ShoggothRequest = {
  requestId: string;
  user: string;
  guild: string | null;
  channel: string | null;
  manager: boolean;
  kind: "command" | "button" | "modal" | "stringSelect";
  sub?: string;
  options?: Record<string, { id?: string; bot?: boolean } | string>;
  customId?: string;
  message?: string;
  amount?: string;
};
export type ShoggothEffect = (
  | {
      kind: "refresh";
      channel: string;
      message: string;
    }
  | {
      kind: "update";
      channel: string;
      message: string;
    }
  | {
      kind: "reply";
      placeholder: string;
    }
) &
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { payload: any };

export async function request(
  body: ShoggothRequest,
): Promise<ShoggothEffect[]> {
  const base = process.env.SHOGGOTH_API_URL,
    key = process.env.SHOGGOTH_API_KEY;
  if (!base || !key) throw Error("Shoggoth API is not configured.");

  const resp = await fetch(base.replace(/\/+$/, "") + "/v1/interaction", {
    method: "POST",
    headers: {
      authorization: "Bearer " + key,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw Error("Shoggoth API returned " + resp.status);

  const result = await resp.json().catch(() => ({}));
  if (!Array.isArray(result.effects)) {
    throw Error("Shoggoth API returned invalid effects.");
  } else {
    return result.effects;
  }
}
