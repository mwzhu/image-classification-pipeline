const ANSI_COLORS = [
  '\x1b[36m',  // cyan
  '\x1b[35m',  // magenta
  '\x1b[33m',  // yellow
  '\x1b[32m',  // green
  '\x1b[34m',  // blue
  '\x1b[91m',  // bright red
  '\x1b[96m',  // bright cyan
  '\x1b[95m',  // bright magenta
  '\x1b[93m',  // bright yellow
  '\x1b[92m',  // bright green
  '\x1b[94m',  // bright blue
  '\x1b[97m',  // bright white
];

const RESET = '\x1b[0m';

function hashLabel(label: string): number {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash << 5) - hash + label.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export interface Logger {
  log: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export function createLogger(label: string): Logger {
  const color = ANSI_COLORS[hashLabel(label) % ANSI_COLORS.length];
  const prefix = `${color}[${label}]${RESET}`;

  return {
    log:   (...args) => console.log(prefix, ...args),
    info:  (...args) => console.log(prefix, ...args),
    warn:  (...args) => console.warn(`${prefix} \x1b[33m⚠${RESET}`, ...args),
    error: (...args) => console.error(`${prefix} \x1b[31m✗${RESET}`, ...args),
  };
}
