#!/usr/bin/env node
/** Audit one content-free trial export. Never pool repeated trials automatically. */
import fs from 'node:fs';
import { auditTrialReport, formatTrialAudit } from '../local-ai-trial-report.mjs';

try {
  const args = process.argv.slice(2);
  if (args.length < 1 || args.length > 2) throw new Error('Usage: node mvp/prototipo/tools/ai-trial-report.mjs INPUT.json [OUTPUT.json]');
  if (fs.statSync(args[0]).size > 1024 * 1024) throw new Error('TRIAL_REPORT_FILE_TOO_LARGE');
  let input;
  try { input = JSON.parse(fs.readFileSync(args[0], 'utf8')); }
  catch { throw new Error('TRIAL_REPORT_JSON_INVALID'); }
  const audited = auditTrialReport(input);
  if (args[1]) fs.writeFileSync(args[1], `${JSON.stringify(audited, null, 2)}\n`, { flag: 'wx' });
  console.log(formatTrialAudit(audited));
  if (args[1]) console.log('Analysis JSON written. The input report was not changed.');
} catch (error) {
  // Avoid printing JSON snippets or personal paths from parser/filesystem errors.
  const message = String(error?.message || '');
  console.error(message.startsWith('TRIAL_REPORT_') || message.startsWith('Usage:') ? message
    : error?.code === 'EEXIST' ? 'TRIAL_REPORT_OUTPUT_EXISTS: choose a new output filename.'
    : 'TRIAL_REPORT_FILE_ACCESS_FAILED');
  process.exitCode = 2;
}
