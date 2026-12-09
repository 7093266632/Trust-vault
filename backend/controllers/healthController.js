import { getHealthReport } from '../services/healthService.js';

export function getHealth(_req, res) {
  const report = getHealthReport();
  res.status(200).json(report);
}
