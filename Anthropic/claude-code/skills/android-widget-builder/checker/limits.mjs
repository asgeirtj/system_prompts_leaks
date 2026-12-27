export const APP = {
  depth: 24, nodes: 400, rows: 100, rowNodes: 1600, codeBytes: 65536, savedBytes: 65536, jsonDepth: 128, fetchBytes: 524288, sharedFetchBlocks: 3, fetchesPerRun: 100, bytesPerDay: 52428800,
  feedBytes: 16384, feedWait: 1800, connectorCalls: 8, connectorInput: 16384, connectorResult: 262144, smallestFont: 11, images: 8, args: 1024,
  shortReadBytes: 400, shortReadsPerRun: 24, writesPerRun: 8, askPrompt: 8000, askSystem: 4000,
};

export const ROOM = { edge: 8, target: 32, overlap: 4, margin: 16 };

export const MARGINS = [0.01, 0.03];

export const REPEATS = 6,
  STEPS = 24,
  LOTS = 48,
  DAYS = 31,
  SLOW = 1500;

export const VITAL = /^(reset|restart|retry|again|new|start|replay)/i;

export const SIZED = new Set(['G5', 'G11', 'G12']);

export const BUGS = new Set(['G2', 'G7', 'G21']);

const SPOKEN = new Set(['G24', 'G25', 'G26', 'G27', 'P21', 'P24', 'P25', 'P26', 'P27']);

export const FIRM = new Set([...SPOKEN, 'S13', 'S17', 'P12', 'T23']);

export const SLIPS = new Set(['G33', 'G34', 'P28', 'P29', 'P31', 'P32']);

export const HELD = new Set([...FIRM, ...SLIPS, ...SIZED, 'D1', 'D10', 'G9', 'G15', 'G29', 'G30', 'G31', 'G32', 'G35', 'G36', 'P2', 'P6', 'P11', 'P30', 'T1', 'T2', 'T3', 'T4', 'T5', 'T9', 'T10', 'T12', 'T16', 'T18']);

export const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const ROUNDS = 12,
  PLAIN_ROUNDS = 6,
  BORROW_ROUNDS = 8,
  SOFT_ROUNDS = 7,
  DESIGN_ROUNDS = 1,
  HELD_ROUNDS = 3;
