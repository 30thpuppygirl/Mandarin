import { GuildMember } from "discord.js";
import { getUser, request } from "../../helpers/scim.js";
import { Mandarin } from "../../types.js";

export default async function (_: Mandarin, member: GuildMember) {
  // Skip if SCIM is not configured
  if (!process.env.SCIM_CLI_URL || !process.env.SCIM_CLI_HEADERS) return;

  // Get the user in SCIM
  const user = await getUser(member.id);
  if (!user) {
    return;
  }

  // Mark account as inactive
  const updateRequest = await request(user.meta.location, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      Operations: [
        {
          op: "replace",
          path: "active",
          value: false,
        },
        {
          op: "replace",
          path: "displayName",
          value: user.displayName.replace(/ \(Deactivated\)$/g, "") + " (Deactivated)",
        }
      ],
      schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
    }),
  })
    .then((r) => r.json())
    .catch((err) =>
      console.error(
        "Failed to update user in wiki SCIM",
        user.id,
        member.id,
        err,
      ),
    );

  if (!updateRequest || !updateRequest.id) {
    console.error(
      "Deactivate request appears to have failed",
      user.id,
      member.id,
      updateRequest,
    );
  } else {
    console.info(
      "Deactivate request in wiki SCIM was successful",
      JSON.stringify(updateRequest),
    );
  }
}
