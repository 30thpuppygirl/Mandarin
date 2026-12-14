import type { Mandarin } from "../types.js";

type Props = {
  client: Mandarin;
  userId: string;
  purpose: string;
};

export default async function ({
  client,
  userId,
  purpose,
}: Props): Promise<boolean> {
  const [user_consent] = await client.models.consent
    .findOrCreate({
      where: {
        userId,
      },
      defaults: {
        userId,
        permissions: "",
      },
    })
    .catch((err) => {
      console.error("Failed to findOrCreate consent", userId, purpose, err);
      return [null];
    });

  return user_consent
    ? user_consent.permissions.split("|").includes(purpose)
    : false;
}
