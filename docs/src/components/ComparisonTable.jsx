import { Check, Minus } from 'lucide-react';

const features = [
  'Port, PID and process name',
  'Project name from a manifest or Git',
  'Full command line',
  'Process uptime',
  'Risk-based confirmation',
  'Checks for reused process IDs',
  'Warnings for ports that keep coming back',
  'Docker container detection and graceful stops',
  'Local history of freed ports',
  'Windows tray controls',
];

export default function ComparisonTable() {
  return (
    <div className="comparison-card" id="comparison-table-card">
      <table className="comp-table">
        <thead>
          <tr>
            <th>Feature</th>
            <th>Basic port lookup</th>
            <th>portfind</th>
          </tr>
        </thead>
        <tbody>
          {features.map((feature, index) => (
            <tr key={feature}>
              <td>{feature}</td>
              <td>{index === 0
                ? <Check size={18} role="img" aria-label="Included" />
                : <Minus size={16} role="img" aria-label="Not included" />}</td>
              <td><Check size={18} role="img" aria-label="Included" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
