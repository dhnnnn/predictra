const MARKET_ID = process.env.NEXT_PUBLIC_MARKET_CONTRACT_ID ?? "";
const USDC_ID = process.env.NEXT_PUBLIC_USDC_CONTRACT_ID ?? "";
const ORACLE_ID = process.env.NEXT_PUBLIC_MOCK_ORACLE_CONTRACT_ID ?? "";

const DEPLOYED = [
  {
    name: "predictra-market",
    desc: "Parimutuel binary markets · circuit breaker · refunds",
    id: MARKET_ID,
  },
  {
    name: "Testnet USDC (SAC)",
    desc: "Settlement token · issuer-scoped testnet asset",
    id: USDC_ID,
  },
  {
    name: "mock-oracle",
    desc: "Demo price feed with set_price for breaker simulation",
    id: ORACLE_ID,
  },
];

export function DeployedContracts() {
  if (!MARKET_ID) return null;

  return (
    <section className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
            Live on Stellar Testnet
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.875rem" }}>
            Deployed with stellar-cli v30.1.0 — real contract instances. The
            oracle entry is an honest mock feed used to demonstrate the
            circuit breaker on Testnet.
          </p>
        </div>
        <span className="pill pill-good">
          <span className="dot live" />
          Deployed
        </span>
      </div>

      <div className="list">
        {DEPLOYED.map((c) => (
          <div className="list-row" key={c.name}>
            <div>
              <div className="mono" style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                {c.name}
              </div>
              <div className="muted" style={{ fontSize: "0.8rem" }}>
                {c.desc}
              </div>
            </div>
            <a
              href={`https://stellar.expert/explorer/testnet/contract/${c.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mono"
              style={{ fontSize: "0.78rem", wordBreak: "break-all" }}
            >
              {c.id} ↗
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
