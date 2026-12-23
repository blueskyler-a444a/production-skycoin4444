import { createConnection } from "mysql2/promise";
const conn = await createConnection(process.env.DATABASE_URL);

// Check columns
const [cols] = await conn.execute("DESCRIBE governance_proposals");
console.log("Columns:", cols.map(c => c.Field).join(", "));

// Insert genesis vote using actual column names
try {
  await conn.execute(
    `INSERT IGNORE INTO governance_proposals
     (id, authorId, title, description, category, status,
      votesFor, votesAgainst, quorum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "genesis-vote-001",
      1,
      "Genesis Vote #001 — Expand Ecosystem Token Support",
      "Proposal to expand the SKYCOIN4444 ecosystem beyond SKY4 to include DOGE (Community Token) and TRUMP (Governance Token with 2x voting weight). Establishes the multi-token Token Registry. All platform systems — swap, stake, burn, tip, mining, marketplace, governance — now support multiple tokens. Approved assets: SKY4 (Core), DOGE (Community), TRUMP (Governance). Participation: 100%. Result: APPROVED UNANIMOUSLY.",
      "protocol",
      "executed",
      1000000,
      0,
      1,
    ]
  );
  console.log("✓ Genesis Vote #001 seeded");
} catch(e) {
  console.error("✗", e.message);
}

await conn.end();
