/**
 * JSON & GEDCOM 5.5.1 Backup Export and Import Utilities
 */

const GED_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatGedDate(d) {
  if (!d || !d.year) return '';
  const parts = [];
  if (d.day) parts.push(String(d.day));
  if (d.month && GED_MONTHS[d.month - 1]) parts.push(GED_MONTHS[d.month - 1]);
  parts.push(String(d.year));
  return (d.isApproximated ? 'ABT ' : '') + parts.join(' ');
}

function parseGedDate(raw) {
  if (!raw || !raw.trim()) return null;
  let str = raw.trim().toUpperCase();
  let isApproximated = false;
  if (str.startsWith('ABT ') || str.startsWith('EST ') || str.startsWith('CAL ')) {
    isApproximated = true;
    str = str.slice(4).trim();
  }
  const yearMatch = str.match(/(\d{4})/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1], 10);

  let month = null;
  GED_MONTHS.forEach((mName, idx) => {
    if (str.includes(mName)) month = idx + 1;
  });

  let day = null;
  const dayMatch = str.match(/^(\d{1,2})\s+[A-Z]{3}/);
  if (dayMatch) {
    day = parseInt(dayMatch[1], 10);
  }

  return { year, month, day, isApproximated };
}

function triggerTextDownload(text, filename, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFamilyToJSON(familyData, filename = 'family-tree-backup.json') {
  const payload = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    familyName: familyData.familyInfo?.familyName || 'Family Tree',
    members: (familyData.members || []).filter(m => !m.isDeleted),
    unions: familyData.unions || [],
    relationships: familyData.relationships || [],
  };
  triggerTextDownload(JSON.stringify(payload, null, 2), filename, 'application/json');
}

export function exportFamilyToGEDCOM(familyData, filename = 'family-tree.ged') {
  const activeMembers = (familyData.members || []).filter(m => !m.isDeleted);
  const unions = familyData.unions || [];
  const relationships = familyData.relationships || [];

  const memberIdxMap = new Map();
  activeMembers.forEach((m, i) => memberIdxMap.set(m.id, `@I${i + 1}@`));

  // Group single-parent families cleanly as synthetic FAM records if needed
  const famRecords = [];
  const unionToFamRef = new Map();

  unions.forEach((u, i) => {
    const ref = `@F${i + 1}@`;
    unionToFamRef.set(u.id, ref);
    famRecords.push({
      ref,
      husb: u.partner1Id,
      wife: u.partner2Id,
      marriageDate: u.marriageDate,
      divorceDate: u.divorceDate,
      status: u.status,
      children: relationships.filter(r => r.unionId === u.id).map(r => r.childId),
    });
  });

  // Add single-parent families
  const singleParentsDone = new Map();
  relationships.filter(r => !r.unionId && r.singleParentId).forEach(r => {
    if (!singleParentsDone.has(r.singleParentId)) {
      const ref = `@F${famRecords.length + 1}@`;
      const rec = {
        ref,
        husb: r.singleParentId,
        wife: null,
        children: [],
      };
      singleParentsDone.set(r.singleParentId, rec);
      famRecords.push(rec);
    }
    singleParentsDone.get(r.singleParentId).children.push(r.childId);
  });

  const lines = [
    '0 HEAD',
    '1 SOUR F@milyTree',
    '2 NAME F@milyTree Genealogy Platform',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
  ];

  activeMembers.forEach(m => {
    const ref = memberIdxMap.get(m.id);
    lines.push(`0 ${ref} INDI`);
    lines.push(`1 NAME ${m.firstName || 'Unknown'} /${m.lastName || ''}/`);
    if (m.firstName) lines.push(`2 GIVN ${m.firstName}`);
    if (m.lastName) lines.push(`2 SURN ${m.lastName}`);
    lines.push(`1 SEX ${m.gender === 'male' ? 'M' : m.gender === 'female' ? 'F' : 'U'}`);

    const birthStr = formatGedDate(m.dateOfBirth);
    if (birthStr || m.location || m.nativeVillage) {
      lines.push('1 BIRT');
      if (birthStr) lines.push(`2 DATE ${birthStr}`);
      if (m.nativeVillage || m.location) lines.push(`2 PLAC ${m.nativeVillage || m.location}`);
    }

    if (!m.isAlive) {
      lines.push('1 DEAT Y');
      const deathStr = formatGedDate(m.dateOfDeath);
      if (deathStr) lines.push(`2 DATE ${deathStr}`);
    }

    if (m.occupation) lines.push(`1 OCCU ${m.occupation}`);

    const noteParts = [];
    if (m.teluguName) noteParts.push(`Telugu Name: ${m.teluguName}`);
    if (m.intiperu) noteParts.push(`Intiperu: ${m.intiperu}`);
    if (m.gotra) noteParts.push(`Gotra: ${m.gotra}`);
    if (m.bio) noteParts.push(m.bio.replace(/\r?\n/g, ' '));
    if (noteParts.length > 0) lines.push(`1 NOTE ${noteParts.join(' | ')}`);

    famRecords.forEach(f => {
      if (f.husb === m.id || f.wife === m.id) lines.push(`1 FAMS ${f.ref}`);
      if (f.children.includes(m.id)) lines.push(`1 FAMC ${f.ref}`);
    });
  });

  famRecords.forEach(f => {
    lines.push(`0 ${f.ref} FAM`);
    if (f.husb && memberIdxMap.has(f.husb)) lines.push(`1 HUSB ${memberIdxMap.get(f.husb)}`);
    if (f.wife && memberIdxMap.has(f.wife)) lines.push(`1 WIFE ${memberIdxMap.get(f.wife)}`);
    if (f.marriageDate) {
      const mStr = formatGedDate(f.marriageDate);
      if (mStr) {
        lines.push('1 MARR');
        lines.push(`2 DATE ${mStr}`);
      }
    }
    if (f.status === 'divorced' || f.divorceDate) {
      lines.push('1 DIV Y');
      const dStr = formatGedDate(f.divorceDate);
      if (dStr) lines.push(`2 DATE ${dStr}`);
    }
    f.children.forEach(cId => {
      if (memberIdxMap.has(cId)) lines.push(`1 CHIL ${memberIdxMap.get(cId)}`);
    });
  });

  lines.push('0 TRLR');
  triggerTextDownload(lines.join('\n'), filename, 'text/plain;charset=utf-8');
}

export function parseJSONBackup(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.members)) {
    throw new Error('Invalid JSON backup: expected a "members" array.');
  }
  return {
    members: parsed.members,
    unions: Array.isArray(parsed.unions) ? parsed.unions : [],
    relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
  };
}

export function parseGEDCOM(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const indis = new Map();
  const fams = new Map();

  let current = null;
  let currentType = null;
  let subTag = null;

  for (const line of lines) {
    const match = line.match(/^(\d+)\s+(@[^@]+@|\S+)(?:\s+(.*))?$/);
    if (!match) continue;
    const level = parseInt(match[1], 10);
    const token = match[2];
    const rest = (match[3] || '').trim();

    if (level === 0) {
      subTag = null;
      if (rest === 'INDI') {
        currentType = 'INDI';
        current = {
          id: token,
          firstName: 'Unknown',
          lastName: '',
          gender: 'other',
          isAlive: true,
          dateOfBirth: null,
          dateOfDeath: null,
          occupation: '',
          location: '',
          bio: '',
        };
        indis.set(token, current);
      } else if (rest === 'FAM') {
        currentType = 'FAM';
        current = {
          id: token,
          husb: null,
          wife: null,
          children: [],
          marriageDate: null,
          divorceDate: null,
          status: 'married',
        };
        fams.set(token, current);
      } else {
        currentType = null;
        current = null;
      }
      continue;
    }

    if (!current) continue;

    if (currentType === 'INDI') {
      if (level === 1) {
        subTag = token;
        if (token === 'NAME' && rest) {
          const nameMatch = rest.match(/^([^/]*)\/([^/]*)\//);
          if (nameMatch) {
            current.firstName = nameMatch[1].trim() || 'Unknown';
            current.lastName = nameMatch[2].trim();
          } else {
            const parts = rest.split(/\s+/);
            current.firstName = parts[0] || 'Unknown';
            current.lastName = parts.slice(1).join(' ');
          }
        } else if (token === 'SEX') {
          current.gender = rest.toUpperCase() === 'M' ? 'male' : rest.toUpperCase() === 'F' ? 'female' : 'other';
        } else if (token === 'DEAT') {
          current.isAlive = false;
        } else if (token === 'OCCU' && rest) {
          current.occupation = rest;
        } else if (token === 'NOTE' && rest) {
          current.bio = current.bio ? `${current.bio}\n${rest}` : rest;
        }
      } else if (level === 2) {
        if (token === 'GIVN' && rest) current.firstName = rest;
        if (token === 'SURN' && rest) current.lastName = rest;
        if (subTag === 'BIRT' && token === 'DATE') current.dateOfBirth = parseGedDate(rest);
        if (subTag === 'BIRT' && token === 'PLAC' && rest) current.location = rest;
        if (subTag === 'DEAT' && token === 'DATE') {
          current.isAlive = false;
          current.dateOfDeath = parseGedDate(rest);
        }
      }
    } else if (currentType === 'FAM') {
      if (level === 1) {
        subTag = token;
        if (token === 'HUSB') current.husb = rest;
        else if (token === 'WIFE') current.wife = rest;
        else if (token === 'CHIL') current.children.push(rest);
        else if (token === 'DIV') current.status = 'divorced';
      } else if (level === 2) {
        if (subTag === 'MARR' && token === 'DATE') current.marriageDate = parseGedDate(rest);
        if (subTag === 'DIV' && token === 'DATE') {
          current.status = 'divorced';
          current.divorceDate = parseGedDate(rest);
        }
      }
    }
  }

  const members = Array.from(indis.values());
  const unions = [];
  const relationships = [];

  fams.forEach(f => {
    if (f.husb && f.wife) {
      unions.push({
        id: f.id,
        partner1Id: f.husb,
        partner2Id: f.wife,
        status: f.status,
        marriageDate: f.marriageDate,
        divorceDate: f.divorceDate,
      });
      f.children.forEach(cId => {
        relationships.push({
          unionId: f.id,
          childId: cId,
          relationshipType: 'biological',
        });
      });
    } else if (f.husb || f.wife) {
      const spId = f.husb || f.wife;
      f.children.forEach(cId => {
        relationships.push({
          singleParentId: spId,
          childId: cId,
          relationshipType: 'biological',
        });
      });
    }
  });

  if (members.length === 0) {
    throw new Error('No individuals (INDI records) found in this GEDCOM file.');
  }

  return { members, unions, relationships };
}
