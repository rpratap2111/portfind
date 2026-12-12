export default function RiskTiersSection() {
  return (
    <dl className="reference-list" id="risk-tiers-grid">
      <div>
        <dt className="risk low">Low</dt>
        <dd>Development runtimes such as Node, Python, Ruby, Java and children of <code>go run</code>. Press <kbd>y</kbd> to confirm.</dd>
      </div>
      <div>
        <dt className="risk medium">Medium</dt>
        <dd>Unrecognized processes, system services and most containers. Type the process or container name to confirm.</dd>
      </div>
      <div>
        <dt className="risk high">High</dt>
        <dd>Databases such as PostgreSQL and Redis, database containers and processes launched over SSH. Check for active work before typing the name to confirm.</dd>
      </div>
    </dl>
  );
}
