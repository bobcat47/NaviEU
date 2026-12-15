/**
 * Deterministic regex PII floor — OGAC-style guardrail, always on.
 * Everything outbound is scanned and redacted before it leaves the device,
 * even when policy says cloud. Fail-closed on what matches.
 */
export interface Redaction {
  pattern: string;
  label: string;
}

export const PII_PATTERNS: Redaction[] = [
  { pattern: String.raw`\b\d{16}\b`, label: 'card number' },
  { pattern: String.raw`\b\d{3}[-\s]?\d{3}[-\s]?\d{4}\b`, label: 'phone number' },
  { pattern: String.raw`[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}`, label: 'email address' },
  { pattern: String.raw`\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b`, label: 'IP address' },
  { pattern: String.raw`\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b`, label: 'UK postcode' },
  { pattern: String.raw`\b\d{3}\s?\d{2}\s?\d{4}\b`, label: 'SSN-like identifier' },
];

const compiled = PII_PATTERNS.map((p) => ({ ...p, re: new RegExp(p.pattern, 'gi') }));

export interface MaskResult {
  text: string;
  redactions: number;
  labels: string[];
}

export function maskPII(text: string): MaskResult {
  let out = text;
  let count = 0;
  const labels: string[] = [];
  for (const { re, label } of compiled) {
    re.lastIndex = 0;
    out = out.replace(re, () => {
      count += 1;
      if (!labels.includes(label)) labels.push(label);
      return `[REDACTED:${label.toUpperCase().replace(/\s+/g, '_')}]`;
    });
  }
  return { text: out, redactions: count, labels };
}
