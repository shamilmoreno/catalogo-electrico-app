// Extractor automático de imágenes incrustadas en un archivo Excel (.xlsx) sin dependencias externas.
// Soporta tanto imágenes flotantes clásicas (xl/drawings/drawing*.xml) como
// imágenes insertadas dentro de celda de Excel 365 (xl/richData/* + xl/metadata.xml).
//
// Uso:
//   node src/scripts/extractXlsxImages.js "C:\\ruta\\al\\archivo.xlsx"
//   node src/scripts/extractXlsxImages.js "C:\\ruta\\al\\archivo.xlsx" --out ./extracted-images
//   node src/scripts/extractXlsxImages.js "C:\\ruta\\al\\archivo.xlsx" --upload --base-url https://tu-backend.onrender.com
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// --- Lector ZIP mínimo (sin dependencias) ---
function readZipEntries(zipBuffer) {
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuffer.length - 65557);
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('El archivo no es un ZIP / XLSX válido (no se encontró EOCD).');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  let offset = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (zipBuffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = zipBuffer.readUInt16LE(offset + 10);
    const compressedSize = zipBuffer.readUInt32LE(offset + 20);
    const nameLen = zipBuffer.readUInt16LE(offset + 28);
    const extraLen = zipBuffer.readUInt16LE(offset + 30);
    const commentLen = zipBuffer.readUInt16LE(offset + 32);
    const localOffset = zipBuffer.readUInt32LE(offset + 42);
    const name = zipBuffer.toString('utf8', offset + 46, offset + 46 + nameLen);

    const lhNameLen = zipBuffer.readUInt16LE(localOffset + 26);
    const lhExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
    const compressed = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    entries.set(name.replace(/\\/g, '/'), () => {
      if (method === 0) return Buffer.from(compressed);
      if (method === 8) return zlib.inflateRawSync(compressed);
      throw new Error(`Método de compresión ZIP no soportado (${method}) en ${name}`);
    });

    offset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function getText(entries, entryName) {
  const getter = entries.get(entryName);
  return getter ? getter().toString('utf8') : null;
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = siRegex.exec(xml)) !== null) {
    const tParts = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm;
    while ((tm = tRegex.exec(m[1])) !== null) {
      tParts.push(decodeXmlEntities(tm[1]));
    }
    strings.push(tParts.join(''));
  }
  return strings;
}

function colLettersToIndex(letters) {
  let idx = 0;
  for (const ch of letters.toUpperCase()) {
    idx = idx * 26 + (ch.charCodeAt(0) - 64);
  }
  return idx - 1;
}

function parseRels(xml) {
  const rels = new Map();
  if (!xml) return rels;
  const relRegex = /<Relationship\b[^>]*>/g;
  let m;
  while ((m = relRegex.exec(xml)) !== null) {
    const tag = m[0];
    const id = (tag.match(/Id="([^"]+)"/) || [])[1];
    const target = (tag.match(/Target="([^"]+)"/) || [])[1];
    if (id && target) {
      rels.set(id, target);
    }
  }
  return rels;
}

function normalizeZipTarget(baseDir, target) {
  const clean = target.replace(/^\/+/, '');
  if (target.startsWith('/')) return clean;
  return path.posix.normalize(path.posix.join(baseDir, clean));
}

function parseSheetCells(sheetXml, sharedStrings) {
  const rows = new Map(); // rowNum (1-based) -> Map<colIdx, { val, vm }>
  const rowRegex = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRegex.exec(sheetXml)) !== null) {
    const rowAttrs = rm[1];
    const rowBody = rm[2];
    const rowNum = parseInt((rowAttrs.match(/\br="(\d+)"/) || [])[1] || '0', 10);
    if (!rowNum) continue;
    const cellMap = new Map();

    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cellRegex.exec(rowBody)) !== null) {
      const attrs = cm[1];
      const body = cm[2] || '';
      const ref = (attrs.match(/\br="([A-Z]+)\d+"/) || [])[1];
      if (!ref) continue;
      const colIdx = colLettersToIndex(ref);
      const t = (attrs.match(/\bt="([^"]+)"/) || [])[1] || '';
      const vm = (attrs.match(/\bvm="(\d+)"/) || [])[1];
      let val = '';
      if (t === 's') {
        const sIdx = parseInt((body.match(/<v[^>]*>([\s\S]*?)<\/v>/) || [])[1] || '-1', 10);
        val = sIdx >= 0 ? sharedStrings[sIdx] || '' : '';
      } else if (t === 'inlineStr') {
        const tMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
        val = tMatch ? decodeXmlEntities(tMatch[1]) : '';
      } else {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        val = vMatch ? decodeXmlEntities(vMatch[1]) : '';
      }
      cellMap.set(colIdx, { val: val.trim(), vm: vm != null ? parseInt(vm, 10) : null });
    }
    rows.set(rowNum, cellMap);
  }
  return rows;
}

function detectCodeColumns(rows) {
  let codeCol = -1;
  let sapCol = -1;
  for (const [, cellMap] of rows) {
    for (const [colIdx, cell] of cellMap) {
      const up = (cell.val || '').toUpperCase().replace(/\s+/g, ' ');
      if (codeCol === -1 && /C[OÓ]DIGO\s+INTERNO|INTERNAL\s+CODE/.test(up)) {
        codeCol = colIdx;
      }
      if (sapCol === -1 && /\bSAP\b/.test(up)) {
        sapCol = colIdx;
      }
    }
    if (codeCol !== -1 && sapCol !== -1) break;
  }
  return { codeCol, sapCol };
}

function parseRichDataVmToMedia(entries) {
  const vmToMedia = new Map();
  const metadataXml = getText(entries, 'xl/metadata.xml');
  const rvXml = getText(entries, 'xl/richData/rdrichvalue.xml');
  const rvRelXml = getText(entries, 'xl/richData/rdrichvaluerel.xml');
  const rvRelRels = parseRels(getText(entries, 'xl/richData/_rels/rdrichvaluerel.xml.rels'));

  if (!metadataXml || !rvXml || !rvRelXml || rvRelRels.size === 0) {
    return vmToMedia;
  }

  // relIndex (0-based) -> rId -> media path
  const relIdxToMedia = [];
  const relItemRegex = /<rel\b[^>]*r:id="([^"]+)"[^>]*\/?>/g;
  let m;
  while ((m = relItemRegex.exec(rvRelXml)) !== null) {
    const target = rvRelRels.get(m[1]);
    relIdxToMedia.push(target ? normalizeZipTarget('xl/richData', target) : null);
  }

  // rvIndex (0-based) -> relIndex (primer <v> numérico en <rv> de tipo imagen local)
  const rvIdxToMedia = [];
  const rvRegex = /<rv\b[^>]*>([\s\S]*?)<\/rv>/g;
  while ((m = rvRegex.exec(rvXml)) !== null) {
    const vs = [];
    const vRegex = /<v>([\s\S]*?)<\/v>/g;
    let vmMatch;
    while ((vmMatch = vRegex.exec(m[1])) !== null) {
      vs.push(vmMatch[1].trim());
    }
    const relIdx = vs.length > 0 && /^\d+$/.test(vs[0]) ? parseInt(vs[0], 10) : -1;
    rvIdxToMedia.push(relIdx >= 0 ? relIdxToMedia[relIdx] || null : null);
  }

  // valueMetadata -> bk -> rc/@v (1-based vm index maps to 0-based bk index)
  const valMetaBlock = (metadataXml.match(/<valueMetadata\b[^>]*>([\s\S]*?)<\/valueMetadata>/) || [])[1];
  const extMatch = metadataXml.match(/<futureMetadata\b[^>]*name="XLRICHVALUE"[^>]*>([\s\S]*?)<\/futureMetadata>/);
  if (!valMetaBlock || !extMatch) return vmToMedia;

  const futureRvIndices = [];
  const fBkRegex = /<bk>([\s\S]*?)<\/bk>/g;
  while ((m = fBkRegex.exec(extMatch[1])) !== null) {
    const iMatch = m[1].match(/<xlrd:rvb\b[^>]*i="(\d+)"/);
    futureRvIndices.push(iMatch ? parseInt(iMatch[1], 10) : -1);
  }

  let vmIndex = 1;
  const vBkRegex = /<bk>([\s\S]*?)<\/bk>/g;
  while ((m = vBkRegex.exec(valMetaBlock)) !== null) {
    const rcMatch = m[1].match(/<rc\b[^>]*v="(\d+)"/);
    const fIdx = rcMatch ? parseInt(rcMatch[1], 10) : -1;
    const rvIdx = fIdx >= 0 ? futureRvIndices[fIdx] : -1;
    const mediaPath = rvIdx >= 0 ? rvIdxToMedia[rvIdx] : null;
    if (mediaPath) {
      vmToMedia.set(vmIndex, mediaPath);
    }
    vmIndex++;
  }

  return vmToMedia;
}

function parseFloatingDrawingImages(entries, sheetPath) {
  const rowToMedia = new Map(); // rowNum (1-based) -> mediaPath
  const sheetRelsPath = path.posix.join(
    path.posix.dirname(sheetPath),
    '_rels',
    `${path.posix.basename(sheetPath)}.rels`
  );
  const sheetRels = parseRels(getText(entries, sheetRelsPath));

  for (const [, target] of sheetRels) {
    if (!target.includes('drawing')) continue;
    const drawingPath = normalizeZipTarget(path.posix.dirname(sheetPath), target);
    const drawingXml = getText(entries, drawingPath);
    if (!drawingXml) continue;

    const drawingRelsPath = path.posix.join(
      path.posix.dirname(drawingPath),
      '_rels',
      `${path.posix.basename(drawingPath)}.rels`
    );
    const drawingRels = parseRels(getText(entries, drawingRelsPath));

    const anchorRegex = /<xdr:(?:twoCellAnchor|oneCellAnchor)\b[^>]*>([\s\S]*?)<\/xdr:(?:twoCellAnchor|oneCellAnchor)>/g;
    let am;
    while ((am = anchorRegex.exec(drawingXml)) !== null) {
      const body = am[1];
      const fromRowMatch = body.match(/<xdr:from>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/);
      const embedMatch = body.match(/r:embed="([^"]+)"/);
      if (!fromRowMatch || !embedMatch) continue;
      const rowNum = parseInt(fromRowMatch[1], 10) + 1; // convertir 0-based a 1-based
      const mediaTarget = drawingRels.get(embedMatch[1]);
      if (mediaTarget) {
        rowToMedia.set(rowNum, normalizeZipTarget(path.posix.dirname(drawingPath), mediaTarget));
      }
    }
  }
  return rowToMedia;
}

function safeFileStem(raw) {
  return String(raw || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_');
}

function getMimeFromExt(ext) {
  switch (ext.toLowerCase()) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.svg':
      return 'image/svg+xml';
    case '.bmp':
      return 'image/bmp';
    default:
      return 'application/octet-stream';
  }
}

async function main() {
  const args = process.argv.slice(2);
  const xlsxPath = args.find((a) => !a.startsWith('--'));
  if (!xlsxPath || !fs.existsSync(xlsxPath)) {
    console.error(
      'Uso: node src/scripts/extractXlsxImages.js "ruta/al/archivo.xlsx" [--out ./extracted-images] [--upload] [--base-url http://localhost:3000]'
    );
    process.exit(1);
  }

  const outIdx = args.indexOf('--out');
  const outDir =
    outIdx !== -1 && args[outIdx + 1]
      ? path.resolve(args[outIdx + 1])
      : path.resolve(process.cwd(), 'extracted-images');
  const shouldUpload = args.includes('--upload');
  const baseUrlIdx = args.indexOf('--base-url');
  const baseUrl = (
    baseUrlIdx !== -1 && args[baseUrlIdx + 1]
      ? args[baseUrlIdx + 1]
      : `http://localhost:${process.env.PORT || 3000}`
  ).replace(/\/+$/, '');

  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Leyendo XLSX: ${xlsxPath}`);
  const zipBuf = fs.readFileSync(xlsxPath);
  const entries = readZipEntries(zipBuf);
  const sharedStrings = parseSharedStrings(getText(entries, 'xl/sharedStrings.xml'));
  const sheetPath = entries.has('xl/worksheets/sheet1.xml')
    ? 'xl/worksheets/sheet1.xml'
    : Array.from(entries.keys()).find((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k));
  if (!sheetPath) {
    throw new Error('No se encontró ninguna hoja de cálculo en el .xlsx.');
  }

  const rows = parseSheetCells(getText(entries, sheetPath), sharedStrings);
  const { codeCol, sapCol } = detectCodeColumns(rows);
  console.log(`Hoja: ${sheetPath} | Filas: ${rows.size} | col Código Interno: ${codeCol} | col SAP: ${sapCol}`);

  const vmToMedia = parseRichDataVmToMedia(entries);
  const floatingRowToMedia = parseFloatingDrawingImages(entries, sheetPath);
  console.log(`Mapeos Excel 365 RichData: ${vmToMedia.size} | Anclas flotantes: ${floatingRowToMedia.size}`);

  const extracted = [];
  const unmatchedMedia = new Set(
    Array.from(entries.keys()).filter((k) => k.startsWith('xl/media/'))
  );

  for (const [rowNum, cellMap] of rows) {
    let mediaPath = floatingRowToMedia.get(rowNum) || null;
    if (!mediaPath) {
      for (const [, cell] of cellMap) {
        if (cell.vm && vmToMedia.has(cell.vm)) {
          mediaPath = vmToMedia.get(cell.vm);
          break;
        }
      }
    }
    if (!mediaPath || !entries.has(mediaPath)) continue;

    const codeVal = codeCol !== -1 ? cellMap.get(codeCol)?.val || '' : '';
    const sapVal = sapCol !== -1 ? cellMap.get(sapCol)?.val || '' : '';
    const stem = safeFileStem(codeVal || sapVal.split('/')[0] || `row-${rowNum}`);
    const ext = path.posix.extname(mediaPath) || '.png';
    const outFile = `${stem}${ext}`;
    const outPath = path.join(outDir, outFile);
    const buf = entries.get(mediaPath)();

    fs.writeFileSync(outPath, buf);
    unmatchedMedia.delete(mediaPath);
    extracted.push({
      rowNum,
      codigo_interno: codeVal || null,
      codigo_sap: sapVal || null,
      mediaPath,
      file: outFile,
      bytes: buf.length,
    });
  }

  // Opcional: guardar directamente en PostgreSQL (archivos_subidos o S3/R2/Supabase)
  let linkedCount = 0;
  if (shouldUpload && extracted.length > 0) {
    require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
    const { pool } = require('../config/db');
    const { persistUploadedFile } = require('../utils/uploads');

    for (const item of extracted) {
      const targetKey = item.codigo_interno || (item.codigo_sap || '').split('/')[0]?.trim();
      if (!targetKey) continue;

      const matRes = await pool.query(
        `SELECT id FROM materiales
         WHERE LOWER(TRIM(COALESCE(codigo_interno, ''))) = LOWER(TRIM($1))
            OR LOWER(COALESCE(codigo_sap, '')) LIKE '%' || LOWER(TRIM($1)) || '%'
         LIMIT 1`,
        [targetKey]
      );
      if (matRes.rowCount === 0) continue;

      const uniqueName = `${safeFileStem(targetKey)}-${Date.now()}${path.extname(item.file)}`;
      const srcPath = path.join(outDir, item.file);
      const mimeType = getMimeFromExt(path.extname(item.file));
      const tmpCopy = path.join(path.dirname(srcPath), `__tmp_${uniqueName}`);
      fs.copyFileSync(srcPath, tmpCopy);

      const publicUrl = await persistUploadedFile({
        filename: uniqueName,
        mimeType,
        filePath: tmpCopy,
        protoHost: baseUrl,
      });
      await pool.query(
        'UPDATE materiales SET imagen_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [publicUrl, matRes.rows[0].id]
      );
      linkedCount++;
    }
    await pool.end();
  }

  const report = {
    source: xlsxPath,
    outputDir: outDir,
    totalMediaInZip: extracted.length + unmatchedMedia.size,
    extractedCount: extracted.length,
    linkedInDbCount: linkedCount,
    unmatchedMedia: Array.from(unmatchedMedia),
    items: extracted,
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');

  console.log(
    `\nListo: ${extracted.length} imagen(es) extraídas en "${outDir}"` +
      (shouldUpload ? `, ${linkedCount} vinculadas en BD.` : '.') +
      `\nReporte guardado en "${path.join(outDir, 'report.json')}".` +
      (unmatchedMedia.size > 0 ? `\nAviso: ${unmatchedMedia.size} imagen(es) en xl/media no se pudieron mapear a una fila.` : '')
  );
}

main().catch((err) => {
  console.error('Error extrayendo imágenes del XLSX:', err.message);
  process.exit(1);
});
