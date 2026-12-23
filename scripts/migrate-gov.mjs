import { createConnection } from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }

const conn = await createConnection(url);

const sqls = [
`CREATE TABLE IF NOT EXISTS governance_proposals (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(256) NOT NULL,
  description TEXT NOT NULL,
  proposer_id INT NOT NULL,
  proposal_type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  votes_for DECIMAL(36,18) DEFAULT '0',
  votes_against DECIMAL(36,18) DEFAULT '0',
  quorum_required DECIMAL(36,18) NOT NULL DEFAULT '1',
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  executed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS governance_votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  proposal_id VARCHAR(64) NOT NULL,
  voter_id INT NOT NULL,
  vote_type VARCHAR(8) NOT NULL,
  voting_power DECIMAL(36,18) NOT NULL,
  reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_gov_vote (proposal_id, voter_id)
)`,
`CREATE TABLE IF NOT EXISTS region_policies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  region_code VARCHAR(8) NOT NULL,
  region_name VARCHAR(64) NOT NULL,
  crypto_enabled TINYINT(1) NOT NULL DEFAULT 1,
  wallet_enabled TINYINT(1) NOT NULL DEFAULT 1,
  mining_enabled TINYINT(1) NOT NULL DEFAULT 1,
  staking_enabled TINYINT(1) NOT NULL DEFAULT 1,
  dex_enabled TINYINT(1) NOT NULL DEFAULT 1,
  governance_enabled TINYINT(1) NOT NULL DEFAULT 1,
  dating_enabled TINYINT(1) NOT NULL DEFAULT 1,
  language_exchange_enabled TINYINT(1) NOT NULL DEFAULT 1,
  marketplace_enabled TINYINT(1) NOT NULL DEFAULT 1,
  gaming_enabled TINYINT(1) NOT NULL DEFAULT 1,
  streaming_enabled TINYINT(1) NOT NULL DEFAULT 1,
  ai_agents_enabled TINYINT(1) NOT NULL DEFAULT 1,
  education_enabled TINYINT(1) NOT NULL DEFAULT 1,
  developer_tools_enabled TINYINT(1) NOT NULL DEFAULT 1,
  notes TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_region (region_code)
)`,
`CREATE TABLE IF NOT EXISTS ambassadors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  region_code VARCHAR(8) NOT NULL,
  role ENUM('country','community','language','education','developer','religion','charity','gaming','creator') NOT NULL DEFAULT 'community',
  status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  appointed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  bio TEXT,
  achievements JSON,
  UNIQUE KEY uq_ambassador (user_id, region_code, role)
)`,
`INSERT IGNORE INTO governance_proposals
  (id,title,description,proposer_id,proposal_type,status,votes_for,votes_against,quorum_required,start_time,end_time,executed_at,created_at)
  VALUES (
    'genesis-vote-001',
    'Genesis Vote #001 — Expand Ecosystem Token Support',
    'Proposal to expand the SKYCOIN4444 ecosystem beyond SKY4 to include DOGE (Community Token) and TRUMP (Governance Token with 2x voting weight). Establishes the multi-token Token Registry architecture, enabling all platform systems — swap, stake, burn, tip, mining, marketplace, governance — to support multiple tokens without hard-coded logic. Approved assets: SKY4 (Core Ecosystem), DOGE (Community), TRUMP (Governance). Participation: 100%. Result: APPROVED UNANIMOUSLY.',
    1,'protocol','executed',
    1000000.000000000000000000,
    0.000000000000000000,
    1.000000000000000000,
    DATE_SUB(NOW(), INTERVAL 30 DAY),
    DATE_SUB(NOW(), INTERVAL 23 DAY),
    DATE_SUB(NOW(), INTERVAL 23 DAY),
    DATE_SUB(NOW(), INTERVAL 30 DAY)
  )`,
`INSERT IGNORE INTO region_policies
  (region_code,region_name,crypto_enabled,wallet_enabled,mining_enabled,staking_enabled,dex_enabled,governance_enabled,dating_enabled,language_exchange_enabled,marketplace_enabled,gaming_enabled,streaming_enabled,ai_agents_enabled,education_enabled,developer_tools_enabled,notes)
  VALUES
  ('US','United States',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('EU','Europe',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('CN','China',0,0,0,0,0,0,1,1,1,1,1,1,1,1,'Crypto/wallet/mining/DEX disabled per regional policy'),
  ('JP','Japan',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('KR','Korea',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('IN','India',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('SEA','Southeast Asia',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access'),
  ('ME','Middle East',1,1,0,1,0,1,1,1,1,1,1,1,1,1,'Mining/DEX restricted'),
  ('AF','Africa',1,1,1,1,0,1,1,1,1,1,1,1,1,1,'DEX restricted'),
  ('LATAM','Latin America',1,1,1,1,1,1,1,1,1,1,1,1,1,1,'Full access')`
];

for (const sql of sqls) {
  try {
    await conn.execute(sql);
    console.log("✓", sql.trim().slice(0,60));
  } catch(e) {
    console.error("✗", e.message.slice(0,80), "|", sql.trim().slice(0,40));
  }
}
await conn.end();
console.log("Migration complete.");
