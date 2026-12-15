import { STELLAR_CONFIG } from "@predictra/shared";

export default function HomePage() {
  return (
    <main>
      <h1>Predictra</h1>
      <p>
        Hedge real-world risk with prediction markets on Stellar — settled by
        the median, not by manipulation.
      </p>
      <p>Network: {STELLAR_CONFIG.networkPassphrase}</p>
    </main>
  );
}
