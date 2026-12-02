export interface IsoInspectionResult {
  fileName: string;
  filePath: string;
  sizeBytes: number;
  hasIsoExtension: boolean;
  hasIso9660Signature: boolean;
  isPlayStation2Disc: boolean;
  isValidReadablePs2Iso: boolean;
  volumeIdentifier: string | null;
  systemIdentifier: string | null;
  bootExecutable: string | null;
  videoMode: string | null;
  logicalBlockSize: number;
  volumeSpaceBlocks: number;
  headerStatusMessage: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(2)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatExactBytes(bytes: number): string {
  return new Intl.NumberFormat('en-US').format(bytes);
}

const PACKAGE_NAME_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

export function validateAndroidPackageName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Package name is required.';
  if (!PACKAGE_NAME_REGEX.test(trimmed)) {
    return 'Use valid reverse-domain syntax (e.g. com.ps2game.title).';
  }
  return null;
}

export function suggestGameAndPackage(
  fileName: string,
  volumeIdentifier: string | null
): {
  gameName: string;
  packageName: string;
} {
  const base = (volumeIdentifier || fileName.replace(/\.(iso|bin|img)$/i, ''))
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const gameName = base || 'PlayStation 2 Title';
  const slug = (volumeIdentifier || fileName.replace(/\.(iso|bin|img)$/i, ''))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  const safeSlug = slug ? (/^[a-z]/.test(slug) ? slug : `g${slug}`) : 'ps2title';

  return {
    gameName,
    packageName: `com.ps2game.${safeSlug.slice(0, 28)}`,
  };
}

function resolveFileDisplayPath(file: File): string {
  const maybeWithPath = file as File & { path?: string };
  if (typeof maybeWithPath.path === 'string' && maybeWithPath.path.trim().length > 0) {
    return maybeWithPath.path;
  }
  if (file.webkitRelativePath && file.webkitRelativePath.trim().length > 0) {
    return file.webkitRelativePath;
  }
  return `/${file.name}`;
}

async function readSliceBytes(file: File, offset: number, length: number): Promise<Uint8Array> {
  if (offset < 0 || length <= 0 || offset >= file.size) {
    return new Uint8Array(0);
  }
  const end = Math.min(file.size, offset + length);
  try {
    const buffer = await file.slice(offset, end).arrayBuffer();
    return new Uint8Array(buffer);
  } catch (err) {
    if (err instanceof DOMException) {
      if (err.name === 'NotReadableError' || err.name === 'SecurityError') {
        throw new Error(
          `Permission denied or file became unreadable ("${file.name}"). Re-select the ISO file.`
        );
      }
      if (err.name === 'NotFoundError') {
        throw new Error(`The selected file "${file.name}" could not be found or was moved.`);
      }
    }
    throw new Error(
      `Unable to read byte range [${offset}..${end}] from "${file.name}".`
    );
  }
}

function findFileInIsoDirectory(
  dirBytes: Uint8Array,
  targetName: string
): { extentLba: number; dataLength: number } | null {
  const SECTOR_SIZE = 2048;
  const view = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  let offset = 0;

  while (offset < dirBytes.length) {
    const recordLen = dirBytes[offset];
    if (recordLen === 0) {
      const nextSector = (Math.floor(offset / SECTOR_SIZE) + 1) * SECTOR_SIZE;
      if (nextSector <= offset || nextSector >= dirBytes.length) break;
      offset = nextSector;
      continue;
    }
    if (offset + recordLen > dirBytes.length || recordLen < 34) break;

    const nameLen = dirBytes[offset + 32];
    if (nameLen > 0 && offset + 33 + nameLen <= dirBytes.length) {
      const decoder = new TextDecoder('ascii');
      const rawName = decoder.decode(dirBytes.subarray(offset + 33, offset + 33 + nameLen));
      const normalized = rawName.split(';')[0].trim().toUpperCase();
      if (normalized === targetName.toUpperCase()) {
        const extentLba = view.getUint32(offset + 2, true);
        const dataLength = view.getUint32(offset + 10, true);
        return { extentLba, dataLength };
      }
    }
    offset += recordLen;
  }

  return null;
}

function parseSystemCnf(cnfText: string): { boot2: string | null; vmode: string | null } {
  let boot2: string | null = null;
  let vmode: string | null = null;

  for (const rawLine of cnfText.split(/\r?\n/)) {
    const line = rawLine.trim();
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim().toUpperCase();
    const val = line.slice(eqIndex + 1).trim();
    if (key === 'BOOT2' && val) boot2 = val;
    if (key === 'VMODE' && val) vmode = val;
  }

  return { boot2, vmode };
}

/**
 * Inspects only the ISO-9660 Primary Volume Descriptor (Sector 16 at 0x8000),
 * Root Directory extent (up to 64 KB), and SYSTEM.CNF (up to 4 KB) using
 * Blob.slice(), supporting multi-gigabyte (>1 GB / 4.7 GB / 8.5 GB) PS2 ISOs
 * without loading the file into RAM.
 */
export async function inspectIsoFile(file: File): Promise<IsoInspectionResult> {
  const SECTOR_DEFAULT = 2048;
  const PVD_OFFSET = 16 * SECTOR_DEFAULT; // 0x8000 = 32768
  const MAX_DIR_BYTES = 64 * 1024;
  const MAX_CNF_BYTES = 4096;

  const filePath = resolveFileDisplayPath(file);
  const hasIsoExtension = /\.iso$/i.test(file.name);

  if (file.size === 0) {
    return {
      fileName: file.name,
      filePath,
      sizeBytes: 0,
      hasIsoExtension,
      hasIso9660Signature: false,
      isPlayStation2Disc: false,
      isValidReadablePs2Iso: false,
      volumeIdentifier: null,
      systemIdentifier: null,
      bootExecutable: null,
      videoMode: null,
      logicalBlockSize: 0,
      volumeSpaceBlocks: 0,
      headerStatusMessage: 'Selected file is empty (0 bytes).',
    };
  }

  if (file.size < PVD_OFFSET + 190) {
    return {
      fileName: file.name,
      filePath,
      sizeBytes: file.size,
      hasIsoExtension,
      hasIso9660Signature: false,
      isPlayStation2Disc: false,
      isValidReadablePs2Iso: false,
      volumeIdentifier: null,
      systemIdentifier: null,
      bootExecutable: null,
      videoMode: null,
      logicalBlockSize: 0,
      volumeSpaceBlocks: 0,
      headerStatusMessage: `File is smaller than 32 KB (${formatBytes(file.size)}); ISO-9660 Primary Volume Descriptor at 0x8000 is absent.`,
    };
  }

  const pvd = await readSliceBytes(file, PVD_OFFSET, SECTOR_DEFAULT);
  if (pvd.length < 190) {
    return {
      fileName: file.name,
      filePath,
      sizeBytes: file.size,
      hasIsoExtension,
      hasIso9660Signature: false,
      isPlayStation2Disc: false,
      isValidReadablePs2Iso: false,
      volumeIdentifier: null,
      systemIdentifier: null,
      bootExecutable: null,
      videoMode: null,
      logicalBlockSize: 0,
      volumeSpaceBlocks: 0,
      headerStatusMessage: 'Unable to read Sector 16 (0x8000) from the selected file.',
    };
  }

  const typeCode = pvd[0];
  const magic = String.fromCharCode(pvd[1], pvd[2], pvd[3], pvd[4], pvd[5]);
  const hasIso9660Signature = typeCode === 0x01 && magic === 'CD001';

  if (!hasIso9660Signature) {
    return {
      fileName: file.name,
      filePath,
      sizeBytes: file.size,
      hasIsoExtension,
      hasIso9660Signature: false,
      isPlayStation2Disc: false,
      isValidReadablePs2Iso: false,
      volumeIdentifier: null,
      systemIdentifier: null,
      bootExecutable: null,
      videoMode: null,
      logicalBlockSize: 0,
      volumeSpaceBlocks: 0,
      headerStatusMessage: !hasIsoExtension
        ? `Invalid file "${file.name}": missing .iso extension and ISO-9660 CD001 header.`
        : 'Sector 16 (0x8000) does not contain a valid ISO-9660 CD001 Primary Volume Descriptor.',
    };
  }

  const decoder = new TextDecoder('ascii');
  const systemIdentifier = decoder.decode(pvd.subarray(8, 40)).trim() || null;
  const volumeIdentifier = decoder.decode(pvd.subarray(40, 72)).trim() || null;

  const pvdView = new DataView(pvd.buffer, pvd.byteOffset, pvd.byteLength);
  const volumeSpaceBlocks = pvdView.getUint32(80, true);
  const logicalBlockSize = pvdView.getUint16(128, true);
  const blockSize = logicalBlockSize >= 512 ? logicalBlockSize : SECTOR_DEFAULT;

  const rootExtentLba = pvdView.getUint32(156 + 2, true);
  const rootDataLength = Math.min(pvdView.getUint32(156 + 10, true), MAX_DIR_BYTES);
  const rootOffset = rootExtentLba * blockSize;

  let bootExecutable: string | null = null;
  let videoMode: string | null = null;

  if (rootOffset > 0 && rootDataLength > 0 && rootOffset + rootDataLength <= file.size) {
    const rootBytes = await readSliceBytes(file, rootOffset, rootDataLength);
    const sysCnfEntry = findFileInIsoDirectory(rootBytes, 'SYSTEM.CNF');
    if (sysCnfEntry) {
      const cnfOffset = sysCnfEntry.extentLba * blockSize;
      const cnfLength = Math.min(sysCnfEntry.dataLength, MAX_CNF_BYTES);
      if (cnfOffset > 0 && cnfLength > 0 && cnfOffset + cnfLength <= file.size) {
        const cnfBytes = await readSliceBytes(file, cnfOffset, cnfLength);
        const cnfText = decoder.decode(cnfBytes);
        const parsedCnf = parseSystemCnf(cnfText);
        bootExecutable = parsedCnf.boot2;
        videoMode = parsedCnf.vmode;
      }
    }
  }

  const isPlayStationSystem = systemIdentifier?.toUpperCase() === 'PLAYSTATION';
  const isPlayStation2Disc = Boolean(bootExecutable) || isPlayStationSystem;
  const isValidReadablePs2Iso = hasIsoExtension && hasIso9660Signature && isPlayStation2Disc;

  let headerStatusMessage: string;
  if (!hasIsoExtension) {
    headerStatusMessage = `Selected file "${file.name}" does not have a .iso extension.`;
  } else if (bootExecutable) {
    headerStatusMessage = `Verified readable PS2 ISO · BOOT2 ${bootExecutable}${
      videoMode ? ` · ${videoMode}` : ''
    }`;
  } else if (isPlayStationSystem) {
    headerStatusMessage =
      'Verified ISO-9660 PLAYSTATION volume (SYSTEM.CNF BOOT2 entry not present in root directory).';
  } else {
    headerStatusMessage =
      'Valid ISO-9660 image, but not a PlayStation 2 disc (missing PLAYSTATION / SYSTEM.CNF BOOT2 signature).';
  }

  return {
    fileName: file.name,
    filePath,
    sizeBytes: file.size,
    hasIsoExtension,
    hasIso9660Signature,
    isPlayStation2Disc,
    isValidReadablePs2Iso,
    volumeIdentifier,
    systemIdentifier,
    bootExecutable,
    videoMode,
    logicalBlockSize,
    volumeSpaceBlocks,
    headerStatusMessage,
  };
}
