import "dotenv/config";

import jwt from "jsonwebtoken";

const apiUrl = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;

async function main() {
  const loginResponse = await fetch(`${apiUrl}/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({
      tenantCode: process.env.SEED_TENANT_CODE ?? "DEMO",
      email: process.env.SEED_SUPER_ADMIN_EMAIL ?? "admin@demo.local",
      password: process.env.SEED_SUPER_ADMIN_PASSWORD ?? "ChangeMe123!"
    })
  });

  if (!loginResponse.ok) {
    throw new Error(`Login failed with status ${loginResponse.status}`);
  }

  const loginPayload = (await loginResponse.json()) as {
    accessToken: string;
    refreshToken: string;
  };

  const decoded = jwt.decode(loginPayload.accessToken);
  if (!decoded || typeof decoded !== "object" || !("tenantId" in decoded)) {
    throw new Error("Access token is missing tenant context");
  }

  const meResponse = await fetch(`${apiUrl}/me`, {
    headers: {
      Authorization: `Bearer ${loginPayload.accessToken}`
    }
  });

  if (!meResponse.ok) {
    throw new Error(`/me failed with status ${meResponse.status}`);
  }

  const mePayload = await meResponse.json();

  console.info("verify:auth succeeded");
  console.info(JSON.stringify({ decoded, mePayload }, null, 2));
}

main().catch((error) => {
  console.error("verify:auth failed", error);
  process.exit(1);
});
