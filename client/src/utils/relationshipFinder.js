/**
 * Deep Genealogical & Bilingual Kinship Engine (English + Romanized Telugu Varasa).
 * Supports multi-generation blood relations, Dravidian parity-based Telugu kinship across
 * arbitrary cousin degrees/removals, half/step/adoptive relations, full in-law composition,
 * and alternate blood-connection detection for intermarried branches.
 */

function toId(val) {
  if (!val) return '';
  if (typeof val === 'object') return (val._id || val.id || '').toString();
  return String(val);
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function getGreatPrefix(count) {
  if (count <= 0) return '';
  if (count <= 3) return 'Great-'.repeat(count);
  return `${ordinal(count - 1)} Great-`;
}

function getRemovedText(diff) {
  if (diff === 0) return '';
  if (diff === 1) return 'Once Removed';
  if (diff === 2) return 'Twice Removed';
  if (diff === 3) return 'Thrice Removed';
  return `${diff}x Removed`;
}

function genderWord(member, maleWord, femaleWord, neutralWord = `${maleWord} / ${femaleWord}`) {
  if (member?.gender === 'male') return maleWord;
  if (member?.gender === 'female') return femaleWord;
  return neutralWord;
}

function genderBit(member) {
  if (member?.gender === 'male') return 0;
  if (member?.gender === 'female') return 1;
  return null;
}

function xorBits(membersList) {
  let parity = 0;
  for (const m of membersList) {
    const bit = genderBit(m);
    if (bit === null) return null;
    parity ^= bit;
  }
  return parity;
}

/**
 * Compares chronological seniority between `target` and `reference`.
 * Returns 'older' if `target` is older than `reference`, 'younger' if younger, or null if unknown.
 * Only compares `birthOrder` when `sameSibship` is true.
 */
function compareSeniority(target, reference, sameSibship = false) {
  if (!target || !reference) return null;

  const yA = target.dateOfBirth?.year ? Number(target.dateOfBirth.year) : null;
  const yB = reference.dateOfBirth?.year ? Number(reference.dateOfBirth.year) : null;

  if (yA && yB && yA !== yB) {
    return yA < yB ? 'older' : 'younger';
  }

  if (yA && yB && yA === yB) {
    const mA = Number(target.dateOfBirth?.month || 0);
    const mB = Number(reference.dateOfBirth?.month || 0);
    if (mA && mB && mA !== mB) {
      return mA < mB ? 'older' : 'younger';
    }
    const dA = Number(target.dateOfBirth?.day || 0);
    const dB = Number(reference.dateOfBirth?.day || 0);
    if (dA && dB && dA !== dB) {
      return dA < dB ? 'older' : 'younger';
    }
  }

  if (sameSibship) {
    const oA = target.birthOrder ? Number(target.birthOrder) : null;
    const oB = reference.birthOrder ? Number(reference.birthOrder) : null;
    if (oA && oB && oA !== oB) {
      return oA < oB ? 'older' : 'younger';
    }
  }

  return null;
}

function getSiblingTerm(targetMember, seniority, prefix = '') {
  const isMale = targetMember?.gender === 'male';
  const isFemale = targetMember?.gender === 'female';
  const p = prefix ? `${prefix}` : '';

  if (isMale) {
    if (seniority === 'older') return { english: `Elder ${p}Brother`, telugu: 'Anna' };
    if (seniority === 'younger') return { english: `Younger ${p}Brother`, telugu: 'Thammudu' };
    return { english: `${p}Brother`, telugu: 'Anna / Thammudu' };
  }
  if (isFemale) {
    if (seniority === 'older') return { english: `Elder ${p}Sister`, telugu: 'Akka' };
    if (seniority === 'younger') return { english: `Younger ${p}Sister`, telugu: 'Chelli' };
    return { english: `${p}Sister`, telugu: 'Akka / Chelli' };
  }
  return {
    english: `${p}Sibling`,
    telugu: 'Anna / Thammudu / Akka / Chelli',
  };
}

function getParallelUncleAuntTerm(isTargetMale, isTargetFemale, seniority, sideLabel = '') {
  const side = sideLabel ? `${sideLabel} ` : '';
  if (isTargetMale) {
    if (seniority === 'older') return { english: `${side}Uncle (Elder)`, telugu: 'Peddananna' };
    if (seniority === 'younger') return { english: `${side}Uncle (Younger)`, telugu: 'Babai (Chinna Nanna)' };
    return { english: `${side}Uncle`, telugu: 'Peddananna / Babai' };
  }
  if (isTargetFemale) {
    if (seniority === 'older') return { english: `${side}Aunt (Elder)`, telugu: 'Peddamma' };
    if (seniority === 'younger') return { english: `${side}Aunt (Younger)`, telugu: 'Pinni (Chinnamma)' };
    return { english: `${side}Aunt`, telugu: 'Peddamma / Pinni' };
  }
  return {
    english: `${side}Aunt / Uncle`,
    telugu: 'Peddananna / Babai / Peddamma / Pinni',
  };
}

function getAuntUncleTerm(sideParent, targetMember, seniority) {
  const isParentMale = sideParent?.gender === 'male';
  const isParentFemale = sideParent?.gender === 'female';
  const isTargetMale = targetMember?.gender === 'male';
  const isTargetFemale = targetMember?.gender === 'female';

  if (isParentMale) {
    if (isTargetMale) {
      return getParallelUncleAuntTerm(true, false, seniority, 'Paternal');
    }
    if (isTargetFemale) {
      if (seniority === 'older') return { english: 'Paternal Aunt (Elder)', telugu: 'Atta (Pedda Atta)' };
      if (seniority === 'younger') return { english: 'Paternal Aunt (Younger)', telugu: 'Atta (Chinna Atta)' };
      return { english: 'Paternal Aunt', telugu: 'Atta (Menatta)' };
    }
  }

  if (isParentFemale) {
    if (isTargetMale) {
      if (seniority === 'older') return { english: 'Maternal Uncle (Elder)', telugu: 'Mama (Pedda Menamama)' };
      if (seniority === 'younger') return { english: 'Maternal Uncle (Younger)', telugu: 'Mama (Chinna Menamama)' };
      return { english: 'Maternal Uncle', telugu: 'Mama (Menamama)' };
    }
    if (isTargetFemale) {
      return getParallelUncleAuntTerm(false, true, seniority, 'Maternal');
    }
  }

  return {
    english: isTargetMale ? 'Uncle' : isTargetFemale ? 'Aunt' : 'Aunt / Uncle',
    telugu: isTargetMale ? 'Peddananna / Babai / Mama' : 'Peddamma / Pinni / Atta',
  };
}

function getCrossCousinOrInLawTerm(memberB, seniority, englishLabel) {
  if (memberB?.gender === 'male') {
    if (seniority === 'older') return { english: englishLabel, telugu: 'Bava' };
    if (seniority === 'younger') return { english: englishLabel, telugu: 'Maridi' };
    return { english: englishLabel, telugu: 'Bava / Maridi' };
  }
  if (memberB?.gender === 'female') {
    if (seniority === 'older') return { english: englishLabel, telugu: 'Vadina' };
    if (seniority === 'younger') return { english: englishLabel, telugu: 'Maradalu' };
    return { english: englishLabel, telugu: 'Vadina / Maradalu' };
  }
  return { english: englishLabel, telugu: 'Bava / Maridi / Vadina / Maradalu' };
}

function detectHalfSibling(memberAId, memberBId, parentsOfMember) {
  const pA = parentsOfMember.get(memberAId) || new Set();
  const pB = parentsOfMember.get(memberBId) || new Set();
  let sharedCount = 0;
  pA.forEach(p => {
    if (pB.has(p)) sharedCount++;
  });

  if (sharedCount === 1 && (pA.size >= 2 || pB.size >= 2)) {
    return true;
  }
  return false;
}

function formatDirectRelationType(relType, baseTerm, direction) {
  if (!relType || relType === 'biological') return baseTerm;
  if (relType === 'adoptive') {
    if (direction === 'down') {
      return {
        english: `Adopted ${baseTerm.english}`,
        telugu: `${baseTerm.telugu.split(' ')[0]} (Dattata)`,
      };
    }
    return {
      english: `Adoptive ${baseTerm.english}`,
      telugu: `Pempudu ${baseTerm.telugu}`,
    };
  }
  if (relType === 'foster' || relType === 'guardian') {
    const label = relType === 'guardian' ? 'Guardian' : 'Foster';
    return {
      english: `${label} ${baseTerm.english}`,
      telugu: `Pempudu ${baseTerm.telugu}`,
    };
  }
  if (relType === 'step') {
    return {
      english: `Step-${baseTerm.english}`,
      telugu: direction === 'up'
        ? (baseTerm.english === 'Father' ? 'Saviti Tandri' : 'Saviti Thalli (Pinni)')
        : `Saviti ${baseTerm.telugu.split(' ')[0]}`,
    };
  }
  return baseTerm;
}

function formatGreatUncleAunt({ up, memberB, pathMembers }) {
  const firstParent = pathMembers[1];
  const grandParent = pathMembers[2];
  const isMale = memberB?.gender === 'male';
  const isFemale = memberB?.gender === 'female';
  const sidePrefix =
    firstParent?.gender === 'male'
      ? 'Paternal '
      : firstParent?.gender === 'female'
        ? 'Maternal '
        : '';

  const english = `${sidePrefix}${getGreatPrefix(up - 2)}${genderWord(memberB, 'Uncle', 'Aunt', 'Relative')}`;

  if (up === 3) {
    const seniority = compareSeniority(memberB, grandParent, true);
    if (grandParent?.gender === 'male') {
      if (isMale) {
        if (seniority === 'older') return { english, telugu: 'Pedda Thatha' };
        if (seniority === 'younger') return { english, telugu: 'Chinna Thatha' };
        return { english, telugu: 'Pedda / Chinna Thatha' };
      }
      if (isFemale) {
        return { english, telugu: 'Atta (Grand-Aunt / Menatta Varasa)' };
      }
    } else if (grandParent?.gender === 'female') {
      if (isFemale) {
        const gmaTitle = firstParent?.gender === 'male' ? 'Nanamma' : firstParent?.gender === 'female' ? 'Ammamma' : 'Nanamma / Ammamma';
        if (seniority === 'older') return { english, telugu: `Pedda ${gmaTitle}` };
        if (seniority === 'younger') return { english, telugu: `Chinna ${gmaTitle}` };
        return { english, telugu: gmaTitle };
      }
      if (isMale) {
        return { english, telugu: 'Mama (Grand-Uncle / Menamama Varasa)' };
      }
    }
    return {
      english,
      telugu: isMale ? 'Thatha (Pedda / Chinna)' : 'Nanamma / Ammamma / Atta',
    };
  }

  return {
    english,
    telugu: isMale ? 'Muttatha (Varasa)' : isFemale ? 'Muttamma (Varasa)' : 'Muttatha / Muttamma',
  };
}

function formatBloodRelation({ up, down, memberA, memberB, pathMembers, subEdges = [], parentsOfMember = new Map() }) {
  const isMale = memberB?.gender === 'male';
  const isFemale = memberB?.gender === 'female';
  const firstParent = up >= 1 ? pathMembers[1] : null;
  const sidePrefix =
    up >= 2 && down <= 1 && firstParent?.gender
      ? firstParent.gender === 'male'
        ? 'Paternal '
        : firstParent.gender === 'female'
          ? 'Maternal '
          : ''
      : '';

  if (up === 0 && down === 0) {
    return { english: 'Self', telugu: 'Nenu (Self)', kind: 'self', up: 0, down: 0 };
  }

  // Direct Ancestors (down = 0)
  if (down === 0) {
    if (up === 1) {
      const base = isMale
        ? { english: 'Father', telugu: 'Nanna' }
        : isFemale
          ? { english: 'Mother', telugu: 'Amma' }
          : { english: 'Parent', telugu: 'Nanna / Amma' };
      return {
        ...formatDirectRelationType(subEdges[0]?.relationshipType, base, 'up'),
        kind: 'ancestor',
        up,
        down,
      };
    }
    if (up === 2) {
      if (isMale) {
        return {
          english: `${sidePrefix}Grandfather`,
          telugu: 'Thatha (Tatayya)',
          kind: 'ancestor',
          up,
          down,
        };
      }
      if (isFemale) {
        if (firstParent?.gender === 'male') {
          return { english: 'Paternal Grandmother', telugu: 'Nanamma', kind: 'ancestor', up, down };
        }
        if (firstParent?.gender === 'female') {
          return { english: 'Maternal Grandmother', telugu: 'Ammamma', kind: 'ancestor', up, down };
        }
        return { english: 'Grandmother', telugu: 'Nanamma / Ammamma', kind: 'ancestor', up, down };
      }
      return { english: `${sidePrefix}Grandparent`, telugu: 'Thatha / Nanamma / Ammamma', kind: 'ancestor', up, down };
    }
    if (up === 3) {
      return {
        english: `${sidePrefix}Great-${genderWord(memberB, 'Grandfather', 'Grandmother', 'Grandparent')}`,
        telugu: isMale ? 'Muttatha' : isFemale ? 'Muttamma' : 'Muttatha / Muttamma',
        kind: 'ancestor',
        up,
        down,
      };
    }
    const mahaPrefix = up === 4 ? 'Maha ' : `${up - 2}x `;
    return {
      english: `${sidePrefix}${getGreatPrefix(up - 2)}${genderWord(memberB, 'Grandfather', 'Grandmother', 'Grandparent')}`,
      telugu: isMale ? `${mahaPrefix}Muttatha` : isFemale ? `${mahaPrefix}Muttamma` : `${mahaPrefix}Muttatha / Muttamma`,
      kind: 'ancestor',
      up,
      down,
    };
  }

  // Direct Descendants (up = 0)
  if (up === 0) {
    if (down === 1) {
      const base = isMale
        ? { english: 'Son', telugu: 'Koduku (Abbayi)' }
        : isFemale
          ? { english: 'Daughter', telugu: 'Koothuru (Ammayi)' }
          : { english: 'Child', telugu: 'Koduku / Koothuru' };
      return {
        ...formatDirectRelationType(subEdges[0]?.relationshipType, base, 'down'),
        kind: 'descendant',
        up,
        down,
      };
    }
    if (down === 2) {
      return {
        english: genderWord(memberB, 'Grandson', 'Granddaughter', 'Grandchild'),
        telugu: isMale ? 'Manavadu' : isFemale ? 'Manavaralu' : 'Manavadu / Manavaralu',
        kind: 'descendant',
        up,
        down,
      };
    }
    if (down === 3) {
      return {
        english: `Great-${genderWord(memberB, 'Grandson', 'Granddaughter', 'Grandchild')}`,
        telugu: isMale ? 'Muni Manavadu' : isFemale ? 'Muni Manavaralu' : 'Muni Manavadu / Manavaralu',
        kind: 'descendant',
        up,
        down,
      };
    }
    return {
      english: `${getGreatPrefix(down - 2)}${genderWord(memberB, 'Grandson', 'Granddaughter', 'Grandchild')}`,
      telugu: isMale ? 'Maha Muni Manavadu' : isFemale ? 'Maha Muni Manavaralu' : 'Maha Muni Manavadu / Manavaralu',
      kind: 'descendant',
      up,
      down,
    };
  }

  // Siblings & Half-Siblings (up = 1, down = 1)
  if (up === 1 && down === 1) {
    const isHalf = detectHalfSibling(memberA.id, memberB.id, parentsOfMember);
    const hasStepLink = subEdges.some(e => e.relationshipType === 'step');
    const prefix = hasStepLink ? 'Step-' : isHalf ? 'Half-' : '';
    const seniority = compareSeniority(memberB, memberA, !isHalf);
    const sib = getSiblingTerm(memberB, seniority, prefix);
    return {
      english: sib.english,
      telugu: hasStepLink ? `${sib.telugu} (Step)` : isHalf ? `${sib.telugu} (Half)` : sib.telugu,
      kind: 'sibling',
      isHalf,
      up,
      down,
    };
  }

  // Aunt / Uncle & Great-Aunt / Great-Uncle (up >= 2, down = 1)
  if (up >= 2 && down === 1) {
    if (up === 2) {
      const seniority = compareSeniority(memberB, firstParent, true);
      return {
        ...getAuntUncleTerm(firstParent, memberB, seniority),
        kind: 'aunt_uncle',
        up,
        down,
      };
    }
    return {
      ...formatGreatUncleAunt({ up, memberB, pathMembers }),
      kind: 'great_aunt_uncle',
      up,
      down,
    };
  }

  // Nephew / Niece & Great-Nephew / Great-Niece (up = 1, down >= 2)
  if (up === 1 && down >= 2) {
    const siblingParent = pathMembers[2];
    const hasKnownGenders =
      (memberA?.gender === 'male' || memberA?.gender === 'female') &&
      (siblingParent?.gender === 'male' || siblingParent?.gender === 'female');
    const isCross = hasKnownGenders && memberA.gender !== siblingParent.gender;
    const isParallel = hasKnownGenders && memberA.gender === siblingParent.gender;

    if (down === 2) {
      if (isCross) {
        return {
          english: genderWord(memberB, 'Nephew', 'Niece', 'Nephew / Niece'),
          telugu: isMale ? 'Menalludu' : isFemale ? 'Menakodalu' : 'Menalludu / Menakodalu',
          kind: 'nibling',
          isCross: true,
          up,
          down,
        };
      }
      if (isParallel) {
        return {
          english: genderWord(memberB, 'Nephew', 'Niece', 'Nephew / Niece'),
          telugu: isMale ? 'Abbayi (Koduku Varasa)' : isFemale ? 'Ammayi (Koothuru Varasa)' : 'Abbayi / Ammayi',
          kind: 'nibling',
          isCross: false,
          up,
          down,
        };
      }
      return {
        english: genderWord(memberB, 'Nephew', 'Niece', 'Nephew / Niece'),
        telugu: isMale ? 'Menalludu / Abbayi' : 'Menakodalu / Ammayi',
        kind: 'nibling',
        up,
        down,
      };
    }

    return {
      english: `${getGreatPrefix(down - 2)}${genderWord(memberB, 'Nephew', 'Niece', 'Nephew / Niece')}`,
      telugu: down === 3
        ? (isMale ? 'Manavadu (Sibling Line)' : isFemale ? 'Manavaralu (Sibling Line)' : 'Manavadu / Manavaralu')
        : (isMale ? 'Muni Manavadu' : isFemale ? 'Muni Manavaralu' : 'Muni Manavadu / Manavaralu'),
      kind: 'great_nibling',
      up,
      down,
    };
  }

  // Cousins of ANY degree & ANY removal (up >= 2, down >= 2)
  const degree = Math.min(up, down) - 1;
  const removed = Math.abs(up - down);
  const genDiff = up - down; // + => B is older gen; - => B is younger gen
  const engBase = `${ordinal(degree)} Cousin`;
  const englishCore = removed > 0 ? `${engBase} ${getRemovedText(removed)}` : engBase;

  // Same generation cousins (up === down)
  if (genDiff === 0) {
    const chainBetween = [
      ...pathMembers.slice(1, up),
      ...pathMembers.slice(up + 1, pathMembers.length - 1),
    ];
    const parity = xorBits(chainBetween);
    const seniority = compareSeniority(memberB, memberA, false);

    if (parity === 0) {
      const sib = getSiblingTerm(memberB, seniority);
      return {
        english: `${engBase} (Parallel • ${sib.english})`,
        telugu: sib.telugu,
        kind: 'cousin',
        parity: 0,
        up,
        down,
      };
    }
    if (parity === 1) {
      const cross = getCrossCousinOrInLawTerm(memberB, seniority, `${engBase} (Cross)`);
      return {
        english: `${engBase} (Cross • ${cross.telugu.split(' / ')[0]})`,
        telugu: cross.telugu,
        kind: 'cousin',
        parity: 1,
        up,
        down,
      };
    }
    return {
      english: englishCore,
      telugu: isMale ? 'Anna / Thammudu / Bava' : 'Akka / Chelli / Vadina',
      kind: 'cousin',
      up,
      down,
    };
  }

  // B is 1 generation older than A (e.g., Parent's 1st/2nd Cousin)
  if (genDiff === 1) {
    const chainForUncleGen = [
      ...pathMembers.slice(1, up),
      ...pathMembers.slice(up + 1), // includes memberB!
    ];
    const parity = xorBits(chainForUncleGen);
    const seniority = compareSeniority(memberB, pathMembers[1], false);
    const engWithDir = `${englishCore} (Parent's Cousin)`;

    if (parity === 0) {
      const parallel = getParallelUncleAuntTerm(isMale, isFemale, seniority, '');
      return {
        english: engWithDir,
        telugu: `${parallel.telugu} (Varasa)`,
        kind: 'cousin_uncle_aunt',
        parity: 0,
        up,
        down,
      };
    }
    if (parity === 1) {
      return {
        english: engWithDir,
        telugu: isMale ? 'Mama (Varasa)' : isFemale ? 'Atta (Varasa)' : 'Mama / Atta (Varasa)',
        kind: 'cousin_uncle_aunt',
        parity: 1,
        up,
        down,
      };
    }
    return {
      english: engWithDir,
      telugu: isMale ? 'Peddananna / Babai / Mama' : 'Peddamma / Pinni / Atta',
      kind: 'cousin_uncle_aunt',
      up,
      down,
    };
  }

  // B is 1 generation younger than A (e.g., 1st/2nd Cousin's Child)
  if (genDiff === -1) {
    const chainForChildGen = [
      ...pathMembers.slice(0, up), // includes memberA
      ...pathMembers.slice(up + 1, pathMembers.length - 1), // up to B's parent
    ];
    const parity = xorBits(chainForChildGen);
    const engWithDir = `${englishCore} (Cousin's Child)`;

    if (parity === 0) {
      return {
        english: engWithDir,
        telugu: isMale ? 'Abbayi (Koduku Varasa)' : isFemale ? 'Ammayi (Koothuru Varasa)' : 'Abbayi / Ammayi',
        kind: 'cousin_nibling',
        parity: 0,
        up,
        down,
      };
    }
    if (parity === 1) {
      return {
        english: engWithDir,
        telugu: isMale ? 'Menalludu' : isFemale ? 'Menakodalu' : 'Menalludu / Menakodalu',
        kind: 'cousin_nibling',
        parity: 1,
        up,
        down,
      };
    }
    return {
      english: engWithDir,
      telugu: isMale ? 'Abbayi / Menalludu' : 'Ammayi / Menakodalu',
      kind: 'cousin_nibling',
      up,
      down,
    };
  }

  // B is 2 generations older (Grandparent's Cousin)
  if (genDiff === 2) {
    const chainForGpGen = [...pathMembers.slice(1, up), ...pathMembers.slice(up + 1)];
    const parity = xorBits(chainForGpGen);
    const engWithDir = `${englishCore} (Grandparent Gen)`;
    if (isMale) {
      return {
        english: engWithDir,
        telugu: parity === 1 ? 'Thatha / Mama Varasa' : 'Thatha (Pedda / Chinna)',
        kind: 'cousin_grand',
        up,
        down,
      };
    }
    if (isFemale) {
      return {
        english: engWithDir,
        telugu: parity === 1 ? 'Atta (Grand-Aunt Varasa)' : 'Nanamma / Ammamma Varasa',
        kind: 'cousin_grand',
        up,
        down,
      };
    }
    return { english: engWithDir, telugu: 'Thatha / Nanamma / Ammamma', kind: 'cousin_grand', up, down };
  }

  // B is 2 generations younger (Cousin's Grandchild)
  if (genDiff === -2) {
    return {
      english: `${englishCore} (Grandchild Gen)`,
      telugu: isMale ? 'Manavadu' : isFemale ? 'Manavaralu' : 'Manavadu / Manavaralu',
      kind: 'cousin_grandchild',
      up,
      down,
    };
  }

  if (genDiff >= 3) {
    return {
      english: `${englishCore} (Ancestor Gen)`,
      telugu: isMale ? 'Muttatha' : isFemale ? 'Muttamma' : 'Muttatha / Muttamma',
      kind: 'cousin_ancestor',
      up,
      down,
    };
  }

  return {
    english: `${englishCore} (Descendant Gen)`,
    telugu: isMale ? 'Muni Manavadu' : isFemale ? 'Muni Manavaralu' : 'Muni Manavadu / Manavaralu',
    kind: 'cousin_descendant',
    up,
    down,
  };
}

/**
 * Splits a blood sub-path into pure monotonic [up*, down*] chunks (handles rare `down -> up` co-parent bridges).
 */
function splitMonotonicBloodChunks(subEdges, startMemberIdx, pathMembers) {
  if (subEdges.length === 0) {
    return [{
      up: 0,
      down: 0,
      members: [pathMembers[startMemberIdx]],
      subEdges: [],
    }];
  }

  const chunks = [];
  let curStart = 0;

  for (let i = 1; i < subEdges.length; i++) {
    if (subEdges[i - 1].type === 'down' && subEdges[i].type === 'up') {
      const slice = subEdges.slice(curStart, i);
      chunks.push({
        up: slice.filter(e => e.type === 'up').length,
        down: slice.filter(e => e.type === 'down').length,
        members: pathMembers.slice(startMemberIdx + curStart, startMemberIdx + i + 1),
        subEdges: slice,
      });
      curStart = i;
    }
  }

  const lastSlice = subEdges.slice(curStart);
  chunks.push({
    up: lastSlice.filter(e => e.type === 'up').length,
    down: lastSlice.filter(e => e.type === 'down').length,
    members: pathMembers.slice(startMemberIdx + curStart, startMemberIdx + subEdges.length + 1),
    subEdges: lastSlice,
  });

  return chunks;
}

/**
 * Formats "Spouse's <rel2>" where A -> spouse (via bridge) -> B.
 */
function formatSpousesBloodRelative(memberA, spouse, memberB, rel2, bridge) {
  const isBMale = memberB?.gender === 'male';
  const isBFemale = memberB?.gender === 'female';
  const exEn = bridge.isDivorced ? 'Ex-' : '';
  const exTe = bridge.isDivorced ? 'Maji ' : '';

  if (rel2.kind === 'self') {
    if (bridge.isDivorced) {
      return {
        english: isBMale ? 'Ex-Husband' : isBFemale ? 'Ex-Wife' : 'Ex-Spouse',
        telugu: isBMale ? 'Maji Bharta' : isBFemale ? 'Maji Bharya' : 'Ex-Spouse',
      };
    }
    return {
      english: isBMale ? 'Husband' : isBFemale ? 'Wife' : 'Spouse',
      telugu: isBMale ? 'Bharta' : isBFemale ? 'Bharya' : 'Bharta / Bharya',
    };
  }

  if (rel2.up === 1 && rel2.down === 0) {
    return {
      english: `${exEn}${isBMale ? 'Father-in-law' : isBFemale ? 'Mother-in-law' : 'Parent-in-law'}`,
      telugu: `${exTe}${isBMale ? 'Mamayya (Mama)' : isBFemale ? 'Attayya (Atta)' : 'Mamayya / Attayya'}`,
    };
  }

  if (rel2.up >= 2 && rel2.down === 0) {
    return {
      english: `${exEn}${isBMale ? `${getGreatPrefix(rel2.up - 2)}Grandfather-in-law` : isBFemale ? `${getGreatPrefix(rel2.up - 2)}Grandmother-in-law` : `${getGreatPrefix(rel2.up - 2)}Grandparent-in-law`}`,
      telugu: `${exTe}${rel2.telugu} (In-law)`,
    };
  }

  if (rel2.up === 0 && rel2.down === 1) {
    return {
      english: `${exEn}${isBMale ? 'Step-Son' : isBFemale ? 'Step-Daughter' : 'Step-Child'}`,
      telugu: `${exTe}${isBMale ? 'Saviti Koduku' : isBFemale ? 'Saviti Koothuru' : 'Saviti Koduku / Koothuru'}`,
    };
  }

  if (rel2.up === 0 && rel2.down >= 2) {
    return {
      english: `${exEn}Step-${rel2.english}`,
      telugu: `${exTe}${rel2.telugu} (Step)`,
    };
  }

  if (rel2.up === 1 && rel2.down === 1) {
    const seniority = compareSeniority(memberB, spouse, true);
    const prefix = rel2.isHalf ? 'Half-' : '';
    const eng = `${exEn}${isBMale ? `${prefix}Brother-in-law` : isBFemale ? `${prefix}Sister-in-law` : `${prefix}Sibling-in-law`}`;
    const isAMale = memberA?.gender === 'male';
    const isAFemale = memberA?.gender === 'female';

    if (isBMale) {
      if (isAMale) {
        return {
          english: eng,
          telugu: `${exTe}${seniority === 'older' ? 'Bava' : seniority === 'younger' ? 'Bavamardhi (Maridi)' : 'Bava / Bavamardhi'}`,
        };
      }
      if (isAFemale) {
        return {
          english: eng,
          telugu: `${exTe}${seniority === 'older' ? 'Bava' : seniority === 'younger' ? 'Maridi' : 'Bava / Maridi'}`,
        };
      }
      return { english: eng, telugu: `${exTe}Bava / Maridi` };
    }

    if (isBFemale) {
      if (isAFemale) {
        return {
          english: eng,
          telugu: `${exTe}${seniority === 'older' ? 'Vadina (Aadapaduchu)' : seniority === 'younger' ? 'Maradalu (Aadapaduchu)' : 'Aadapaduchu (Vadina / Maradalu)'}`,
        };
      }
      return {
        english: eng,
        telugu: `${exTe}${seniority === 'older' ? 'Vadina' : seniority === 'younger' ? 'Maradalu' : 'Vadina / Maradalu'}`,
      };
    }

    return { english: eng, telugu: `${exTe}Bava / Maridi / Vadina / Maradalu` };
  }

  // Spouse's Aunt / Uncle (e.g. Wife's Peddananna -> Mama Varasa; Wife's Mama -> Peddananna / Babai Varasa)
  if (rel2.up === 2 && rel2.down === 1) {
    const t = rel2.telugu || '';
    let teluguInLaw = `${t} (In-law)`;
    if (t.includes('Peddananna') || t.includes('Babai')) {
      teluguInLaw = 'Mamayya (Spouse\'s Paternal Uncle)';
    } else if (t.includes('Peddamma') || t.includes('Pinni')) {
      teluguInLaw = 'Attayya (Spouse\'s Maternal Aunt)';
    } else if (t.includes('Mama')) {
      teluguInLaw = 'Mama / Babai (Spouse\'s Maternal Uncle)';
    } else if (t.includes('Atta')) {
      teluguInLaw = 'Atta / Pinni (Spouse\'s Paternal Aunt)';
    }
    return {
      english: `${exEn}${isBMale ? 'Uncle-in-law' : 'Aunt-in-law'} (Spouse's ${rel2.english})`,
      telugu: `${exTe}${teluguInLaw}`,
    };
  }

  // Spouse's Nephew / Niece: married couple uses the same Telugu varasa!
  if (rel2.up === 1 && rel2.down === 2) {
    return {
      english: `${exEn}${isBMale ? 'Nephew-in-law' : isBFemale ? 'Niece-in-law' : 'Nibling-in-law'} (Spouse's ${rel2.english})`,
      telugu: `${exTe}${rel2.telugu}`,
    };
  }

  // Spouse's Cousin
  if (rel2.up >= 2 && rel2.down >= 2) {
    if (rel2.up === rel2.down) {
      const seniority = compareSeniority(memberB, spouse, false);
      const inverted =
        rel2.parity === 0
          ? getCrossCousinOrInLawTerm(memberB, seniority, '')
          : rel2.parity === 1
            ? getSiblingTerm(memberB, seniority)
            : { telugu: rel2.telugu };
      return {
        english: `${exEn}Cousin-in-law (Spouse's ${rel2.english.split(' (')[0]})`,
        telugu: `${exTe}${inverted.telugu}`,
      };
    }
    return {
      english: `${exEn}Spouse's ${rel2.english}`,
      telugu: `${exTe}${rel2.telugu} (In-law)`,
    };
  }

  return {
    english: `${exEn}Spouse's ${rel2.english}`,
    telugu: `${exTe}${rel2.telugu}`,
  };
}

/**
 * Formats "<rel1>'s Spouse" where A -> mid (via rel1) -> B (via bridge).
 */
function formatRelativeSpouse(memberA, mid, memberB, rel1, seg1Members, bridge) {
  const isBMale = memberB?.gender === 'male';
  const isBFemale = memberB?.gender === 'female';
  const exEn = bridge.isDivorced ? 'Ex-' : '';
  const exTe = bridge.isDivorced ? 'Maji ' : '';

  if (rel1.up === 1 && rel1.down === 0) {
    if (bridge.isDivorced) {
      return {
        english: isBMale ? "Parent's Ex-Husband" : isBFemale ? "Parent's Ex-Wife" : "Parent's Ex-Spouse",
        telugu: isBMale ? 'Saviti Tandri (Maji)' : 'Saviti Thalli (Maji)',
      };
    }
    return {
      english: isBMale ? 'Step-Father' : isBFemale ? 'Step-Mother' : 'Step-Parent',
      telugu: isBMale ? 'Saviti Tandri (Nanna)' : isBFemale ? 'Saviti Thalli (Pinni)' : 'Saviti Thalli / Tandri',
    };
  }

  if (rel1.up >= 2 && rel1.down === 0) {
    const side = rel1.english.startsWith('Paternal ')
      ? 'Paternal '
      : rel1.english.startsWith('Maternal ')
        ? 'Maternal '
        : '';
    return {
      english: `${exEn}${side}Step-${getGreatPrefix(rel1.up - 2)}${isBMale ? 'Grandfather' : isBFemale ? 'Grandmother' : 'Grandparent'}`,
      telugu: `${exTe}${isBMale ? 'Thatha' : isBFemale ? 'Nanamma / Ammamma' : 'Thatha / Nanamma'} (Step)`,
    };
  }

  if (rel1.up === 0 && rel1.down === 1) {
    return {
      english: `${exEn}${isBMale ? 'Son-in-law' : isBFemale ? 'Daughter-in-law' : 'Child-in-law'}`,
      telugu: `${exTe}${isBMale ? 'Alludu' : isBFemale ? 'Kodalu' : 'Alludu / Kodalu'}`,
    };
  }

  if (rel1.up === 0 && rel1.down >= 2) {
    const prefix = getGreatPrefix(rel1.down - 2);
    return {
      english: `${exEn}${prefix}${isBMale ? 'Grandson-in-law' : isBFemale ? 'Granddaughter-in-law' : 'Grandchild-in-law'}`,
      telugu: `${exTe}${isBMale ? 'Manavarali Bharta (Alludu)' : isBFemale ? 'Manavadi Bharya (Kodalu)' : 'Alludu / Kodalu'}`,
    };
  }

  if (rel1.up === 1 && rel1.down === 1) {
    const seniority = compareSeniority(mid, memberA, !rel1.isHalf);
    const eng = `${exEn}${isBMale ? 'Brother-in-law' : isBFemale ? 'Sister-in-law' : 'Sibling-in-law'}`;
    if (isBMale) {
      return {
        english: eng,
        telugu: `${exTe}${seniority === 'older' ? 'Bava' : seniority === 'younger' ? 'Maridi (Bavamardhi)' : 'Bava / Maridi'}`,
      };
    }
    if (isBFemale) {
      return {
        english: eng,
        telugu: `${exTe}${seniority === 'older' ? 'Vadina' : seniority === 'younger' ? 'Maradalu (Thammudi Bharya)' : 'Vadina / Maradalu'}`,
      };
    }
    return { english: eng, telugu: `${exTe}Bava / Maridi / Vadina / Maradalu` };
  }

  // Aunt / Uncle by Marriage (up = 2, down = 1 + spouse)
  if (rel1.up === 2 && rel1.down === 1) {
    const sideParent = seg1Members[1];
    const seniority = compareSeniority(mid, sideParent, true);

    if (sideParent?.gender === 'male' && mid?.gender === 'male' && isBFemale) {
      const term = getParallelUncleAuntTerm(false, true, seniority, 'Paternal');
      return { english: `${exEn}${term.english}`, telugu: `${exTe}${term.telugu}` };
    }
    if (sideParent?.gender === 'male' && mid?.gender === 'female' && isBMale) {
      return { english: `${exEn}Paternal Uncle (by Marriage)`, telugu: `${exTe}Mama (Mamayya)` };
    }
    if (sideParent?.gender === 'female' && mid?.gender === 'male' && isBFemale) {
      return { english: `${exEn}Maternal Aunt (by Marriage)`, telugu: `${exTe}Atta (Attayya)` };
    }
    if (sideParent?.gender === 'female' && mid?.gender === 'female' && isBMale) {
      const term = getParallelUncleAuntTerm(true, false, seniority, 'Maternal');
      return { english: `${exEn}${term.english}`, telugu: `${exTe}${term.telugu}` };
    }
    return {
      english: `${exEn}${rel1.english}'s ${isBMale ? 'Husband' : 'Wife'}`,
      telugu: `${exTe}${isBMale ? 'Peddananna / Babai / Mama' : 'Peddamma / Pinni / Atta'}`,
    };
  }

  // Great-Aunt / Great-Uncle by Marriage (up = 3, down = 1 + spouse)
  if (rel1.up === 3 && rel1.down === 1) {
    const firstParent = seg1Members[1];
    const grandParent = seg1Members[2];
    const seniority = compareSeniority(mid, grandParent, true);
    const eng = `${exEn}${firstParent?.gender === 'male' ? 'Paternal ' : firstParent?.gender === 'female' ? 'Maternal ' : ''}Great-${isBMale ? 'Uncle' : 'Aunt'} (by Marriage)`;
    if (grandParent?.gender === 'male' && mid?.gender === 'male' && isBFemale) {
      const gmaTitle = firstParent?.gender === 'male' ? 'Nanamma' : 'Ammamma';
      return {
        english: eng,
        telugu: `${exTe}${seniority === 'older' ? `Pedda ${gmaTitle}` : seniority === 'younger' ? `Chinna ${gmaTitle}` : gmaTitle}`,
      };
    }
    if (grandParent?.gender === 'female' && mid?.gender === 'female' && isBMale) {
      return {
        english: eng,
        telugu: `${exTe}${seniority === 'older' ? 'Pedda Thatha' : seniority === 'younger' ? 'Chinna Thatha' : 'Pedda / Chinna Thatha'}`,
      };
    }
    return {
      english: eng,
      telugu: `${exTe}${isBMale ? 'Thatha / Mama (Grand-Uncle)' : 'Atta / Nanamma / Ammamma'}`,
    };
  }

  // Nephew / Niece's Spouse (up = 1, down = 2 + spouse)
  if (rel1.up === 1 && rel1.down === 2) {
    return {
      english: `${exEn}${isBMale ? "Niece's Husband" : isBFemale ? "Nephew's Wife" : "Nibling's Spouse"}`,
      telugu: `${exTe}${isBMale ? 'Alludu' : isBFemale ? 'Kodalu' : 'Alludu / Kodalu'}`,
    };
  }

  // Cousin's Spouse
  if (rel1.up >= 2 && rel1.down >= 2) {
    if (rel1.up === rel1.down) {
      const seniority = compareSeniority(mid, memberA, false);
      const inverted =
        rel1.parity === 0
          ? getCrossCousinOrInLawTerm(memberB, seniority, '')
          : rel1.parity === 1
            ? getSiblingTerm(memberB, seniority)
            : { telugu: isBMale ? 'Bava / Anna' : 'Vadina / Akka' };
      return {
        english: `${exEn}Cousin-in-law (${rel1.english.split(' (')[0]}'s ${isBMale ? 'Husband' : 'Wife'})`,
        telugu: `${exTe}${inverted.telugu}`,
      };
    }
    if (rel1.up - rel1.down === 1) {
      return {
        english: `${exEn}${rel1.english}'s ${isBMale ? 'Husband' : 'Wife'}`,
        telugu: `${exTe}${isBMale ? 'Peddananna / Babai / Mama' : 'Peddamma / Pinni / Atta'}`,
      };
    }
    if (rel1.down - rel1.up === 1) {
      return {
        english: `${exEn}${rel1.english}'s ${isBMale ? 'Husband' : 'Wife'}`,
        telugu: `${exTe}${isBMale ? 'Alludu' : 'Kodalu'}`,
      };
    }
  }

  return {
    english: `${exEn}${rel1.english}'s ${isBMale ? 'Husband' : isBFemale ? 'Wife' : 'Spouse'}`,
    telugu: `${exTe}${rel1.telugu} → ${isBMale ? 'Bharta' : 'Bharya'}`,
  };
}

/**
 * Formats two non-empty blood segments connected by a single spouse bridge:
 * A --(seg1)--> mid1 ==(spouse)== mid2 --(seg2)--> B
 */
function formatCompoundOneBridge(memberA, memberB, seg1, rel1, bridge, seg2, rel2) {
  const isBMale = memberB?.gender === 'male';
  const isBFemale = memberB?.gender === 'female';

  // Step-Sibling: up + spouse + down
  if (rel1.up === 1 && rel1.down === 0 && rel2.up === 0 && rel2.down === 1) {
    const seniority = compareSeniority(memberB, memberA, false);
    const sib = getSiblingTerm(memberB, seniority, 'Step-');
    return { english: sib.english, telugu: `${sib.telugu} (Saviti)` };
  }

  // Child's Father-in-law / Mother-in-law: down + spouse + up
  if (rel1.up === 0 && rel1.down === 1 && rel2.up === 1 && rel2.down === 0) {
    return {
      english: isBMale ? "Child's Father-in-law (Co-Parent-in-law)" : isBFemale ? "Child's Mother-in-law (Co-Parent-in-law)" : "Child's Parent-in-law",
      telugu: isBMale ? 'Viyyankudu' : isBFemale ? 'Viyyapuralu' : 'Viyyankudu / Viyyapuralu',
    };
  }

  // Child's Spouse's Sibling: down + spouse + up + down
  if (rel1.up === 0 && rel1.down === 1 && rel2.up === 1 && rel2.down === 1) {
    const childInLaw = bridge.memberTo;
    const childInLawTitle = childInLaw?.gender === 'male' ? 'Son-in-law' : 'Daughter-in-law';
    return {
      english: `${childInLawTitle}'s ${rel2.english}`,
      telugu: isBMale ? 'Alludu / Viyyapu Varasa' : 'Kodalu / Viyyapu Varasa',
    };
  }

  // Sibling's Father-in-law / Mother-in-law: up + down + spouse + up
  if (rel1.up === 1 && rel1.down === 1 && rel2.up === 1 && rel2.down === 0) {
    return {
      english: `${rel1.english}'s ${isBMale ? 'Father-in-law' : 'Mother-in-law'}`,
      telugu: isBMale ? 'Viyyankudu / Mamayya (Sibling In-law)' : 'Viyyapuralu / Attayya (Sibling In-law)',
    };
  }

  // Sibling's Brother-in-law / Sister-in-law: up + down + spouse + up + down
  if (rel1.up === 1 && rel1.down === 1 && rel2.up === 1 && rel2.down === 1) {
    return {
      english: `${rel1.english}'s ${isBMale ? 'Brother-in-law' : 'Sister-in-law'}`,
      telugu: isBMale ? 'Bava / Maridi (Viyyapu)' : 'Vadina / Maradalu (Viyyapu)',
    };
  }

  // Parent's Step-Child's Child -> Step-Nephew/Niece: up + spouse + down + down
  if (rel1.up === 1 && rel1.down === 0 && rel2.up === 0 && rel2.down === 2) {
    return {
      english: isBMale ? 'Step-Nephew' : 'Step-Niece',
      telugu: isBMale ? 'Saviti Alludu / Abbayi' : 'Saviti Kodalu / Ammayi',
    };
  }

  // General clean composition: collapse (seg1 + spouse) then compose with rel2
  const leftCollapsed = formatRelativeSpouse(memberA, bridge.memberFrom, bridge.memberTo, rel1, seg1.members, bridge);
  return {
    english: `${leftCollapsed.english}'s ${rel2.english}`,
    telugu: `${leftCollapsed.telugu} → ${rel2.telugu}`,
  };
}

/**
 * Formats 2-bridge patterns like Co-Brother (Thodalludu), Co-Sister (Thodikodalu), etc.
 */
function formatTwoSpouseBridges(memberA, memberB, chunks, chunkRels, spouseBridges) {
  // Pattern: spouse + sibling + spouse -> Co-in-laws!
  if (
    chunks[0].up === 0 && chunks[0].down === 0 &&
    chunks[1].up === 1 && chunks[1].down === 1 &&
    chunks[2].up === 0 && chunks[2].down === 0
  ) {
    const spouse = spouseBridges[0].memberTo;
    const spouseSibling = spouseBridges[1].memberFrom;
    const seniority = compareSeniority(spouseSibling, spouse, !chunkRels[1].isHalf);
    const isBMale = memberB?.gender === 'male';
    const isBFemale = memberB?.gender === 'female';

    // Wife's Sister's Husband -> Thodalludu (Co-Brother)
    if (spouse?.gender === 'female' && spouseSibling?.gender === 'female' && isBMale) {
      return {
        english: 'Co-Brother',
        telugu: seniority === 'older'
          ? 'Pedda Thodalludu'
          : seniority === 'younger'
            ? 'Chinna Thodalludu'
            : 'Thodalludu',
      };
    }

    // Husband's Brother's Wife -> Thodikodalu (Co-Sister)
    if (spouse?.gender === 'male' && spouseSibling?.gender === 'male' && isBFemale) {
      return {
        english: 'Co-Sister',
        telugu: seniority === 'older'
          ? 'Pedda Thodikodalu'
          : seniority === 'younger'
            ? 'Chinna Thodikodalu'
            : 'Thodikodalu',
      };
    }

    // Wife's Brother's Wife -> Sister-in-law (treated like Sister in Telugu: Akka / Chelli)
    if (spouse?.gender === 'female' && spouseSibling?.gender === 'male' && isBFemale) {
      const seniorVsA = compareSeniority(memberB, memberA, false);
      const sib = getSiblingTerm(memberB, seniorVsA);
      return {
        english: "Sister-in-law (Wife's Brother's Wife)",
        telugu: `${sib.telugu} (Sodara Varasa)`,
      };
    }

    // Husband's Sister's Husband -> Brother-in-law (treated like Brother in Telugu: Anna / Thammudu)
    if (spouse?.gender === 'male' && spouseSibling?.gender === 'female' && isBMale) {
      const seniorVsA = compareSeniority(memberB, memberA, false);
      const sib = getSiblingTerm(memberB, seniorVsA);
      return {
        english: "Brother-in-law (Husband's Sister's Husband)",
        telugu: `${sib.telugu} (Sodara Varasa)`,
      };
    }

    return {
      english: isBMale ? "Spouse's Sibling's Husband" : isBFemale ? "Spouse's Sibling's Wife" : "Spouse's Sibling's Spouse",
      telugu: isBMale ? 'Bava / Maridi / Thodalludu' : 'Vadina / Maradalu / Thodikodalu',
    };
  }

  // Pattern: spouse + Parent(1,0) + spouse -> Spouse's Step-Parent (Step-Parent-in-law)
  if (
    chunks[0].up === 0 && chunks[0].down === 0 &&
    chunks[1].up === 1 && chunks[1].down === 0 &&
    chunks[2].up === 0 && chunks[2].down === 0
  ) {
    const isBMale = memberB?.gender === 'male';
    const isBFemale = memberB?.gender === 'female';
    const isEx = spouseBridges[0].isDivorced || spouseBridges[1].isDivorced;
    return {
      english: `${isEx ? 'Former ' : ''}Step-${isBMale ? 'Father-in-law' : isBFemale ? 'Mother-in-law' : 'Parent-in-law'}`,
      telugu: isBMale ? 'Saviti Mamayya (In-law)' : isBFemale ? 'Saviti Attayya (In-law)' : 'Saviti Mamayya / Attayya',
    };
  }

  // Pattern: spouse + Aunt/Uncle(2,1) + spouse -> Spouse's Aunt/Uncle by Marriage
  if (
    chunks[0].up === 0 && chunks[0].down === 0 &&
    chunks[1].up === 2 && chunks[1].down === 1 &&
    chunks[2].up === 0 && chunks[2].down === 0
  ) {
    const isBMale = memberB?.gender === 'male';
    const isBFemale = memberB?.gender === 'female';
    const uncleRel = chunkRels[1];
    return {
      english: `${isBMale ? 'Uncle-in-law' : isBFemale ? 'Aunt-in-law' : 'In-law'} (Spouse's ${uncleRel.english}'s ${isBMale ? 'Husband' : 'Wife'})`,
      telugu: isBMale ? 'Mamayya / Babai (Spouse Side)' : 'Attayya / Pinni (Spouse Side)',
    };
  }

  return null;
}

function formatBloodSegment(chunks, parentsOfMember) {
  if (chunks.length === 1) {
    const c = chunks[0];
    return {
      ...formatBloodRelation({
        up: c.up,
        down: c.down,
        memberA: c.members[0],
        memberB: c.members[c.members.length - 1],
        pathMembers: c.members,
        subEdges: c.subEdges,
        parentsOfMember,
      }),
      category: 'blood',
    };
  }

  // Handle `down, up` co-parent (parents of the same child with no union record linking them)
  if (chunks.length === 2 && chunks[0].up === 0 && chunks[0].down === 1 && chunks[1].up === 1 && chunks[1].down === 0) {
    const target = chunks[1].members[chunks[1].members.length - 1];
    return {
      english: `Co-Parent (${genderWord(target, "Child's Father", "Child's Mother", "Child's Parent")})`,
      telugu: genderWord(target, 'Bharta / Co-Parent', 'Bharya / Co-Parent', 'Co-Parent'),
      category: 'co_parent',
    };
  }

  const partsEn = [];
  const partsTe = [];
  chunks.forEach((c) => {
    const r = formatBloodRelation({
      up: c.up,
      down: c.down,
      memberA: c.members[0],
      memberB: c.members[c.members.length - 1],
      pathMembers: c.members,
      subEdges: c.subEdges,
      parentsOfMember,
    });
    partsEn.push(r.english);
    partsTe.push(r.telugu);
  });
  return {
    english: partsEn.join("'s "),
    telugu: partsTe.join(' → '),
    category: 'extended',
  };
}

/**
 * Formats an arbitrary path (including multi-bridge or co-parent edges) into clean English + Telugu labels.
 */
function resolvePathRelationship({ pathMembers, edgesSequence, parentsOfMember }) {
  const memberA = pathMembers[0];
  const memberB = pathMembers[pathMembers.length - 1];

  // Segment path by 'spouse' edges
  const rawSegments = [];
  const spouseBridges = [];
  let segStartEdge = 0;

  for (let i = 0; i < edgesSequence.length; i++) {
    if (edgesSequence[i].type === 'spouse') {
      rawSegments.push({
        startMemberIdx: segStartEdge,
        subEdges: edgesSequence.slice(segStartEdge, i),
      });
      spouseBridges.push({
        edge: edgesSequence[i],
        memberFrom: pathMembers[i],
        memberTo: pathMembers[i + 1],
        isDivorced: Boolean(edgesSequence[i].isDivorced),
      });
      segStartEdge = i + 1;
    }
  }
  rawSegments.push({
    startMemberIdx: segStartEdge,
    subEdges: edgesSequence.slice(segStartEdge),
  });

  // Expand each blood segment into monotonic [up*, down*] chunks
  // Usually 1 chunk per segment, unless there is a rare `down -> up` co-parent edge without a union
  const segmentChunks = rawSegments.map(seg =>
    splitMonotonicBloodChunks(seg.subEdges, seg.startMemberIdx, pathMembers)
  );

  // Pure blood path (no spouse edges)
  if (spouseBridges.length === 0) {
    return formatBloodSegment(segmentChunks[0], parentsOfMember);
  }

  // Simplify only if each segment has 1 monotonic chunk (true in 99.9% of cases)
  const allSingleChunk = segmentChunks.every(list => list.length === 1);

  if (spouseBridges.length === 1 && allSingleChunk) {
    const c1 = segmentChunks[0][0];
    const c2 = segmentChunks[1][0];
    const bridge = spouseBridges[0];

    const r1 = formatBloodRelation({
      up: c1.up,
      down: c1.down,
      memberA: c1.members[0],
      memberB: c1.members[c1.members.length - 1],
      pathMembers: c1.members,
      subEdges: c1.subEdges,
      parentsOfMember,
    });
    const r2 = formatBloodRelation({
      up: c2.up,
      down: c2.down,
      memberA: c2.members[0],
      memberB: c2.members[c2.members.length - 1],
      pathMembers: c2.members,
      subEdges: c2.subEdges,
      parentsOfMember,
    });

    const isC1Empty = c1.up === 0 && c1.down === 0;
    const isC2Empty = c2.up === 0 && c2.down === 0;

    let res;
    if (isC1Empty) {
      res = formatSpousesBloodRelative(memberA, bridge.memberTo, memberB, r2, bridge);
    } else if (isC2Empty) {
      res = formatRelativeSpouse(memberA, bridge.memberFrom, memberB, r1, c1.members, bridge);
    } else {
      res = formatCompoundOneBridge(memberA, memberB, c1, r1, bridge, c2, r2);
    }

    return {
      ...res,
      category: bridge.isDivorced ? 'former_in_law' : 'in_law',
    };
  }

  if (spouseBridges.length === 2 && allSingleChunk) {
    const chunks = segmentChunks.map(list => list[0]);
    const chunkRels = chunks.map(c =>
      formatBloodRelation({
        up: c.up,
        down: c.down,
        memberA: c.members[0],
        memberB: c.members[c.members.length - 1],
        pathMembers: c.members,
        subEdges: c.subEdges,
        parentsOfMember,
      })
    );

    const specialTwo = formatTwoSpouseBridges(memberA, memberB, chunks, chunkRels, spouseBridges);
    if (specialTwo) {
      return { ...specialTwo, category: 'in_law' };
    }
  }

  // General N-bridge left-to-right reducer for deeply nested cross-marriage paths (depth 5, 6, 8+)
  let acc = null;

  const appendSpouseLabel = (base, br) => {
    const spEn = br.isDivorced
      ? genderWord(br.memberTo, 'Ex-Husband', 'Ex-Wife', 'Ex-Spouse')
      : genderWord(br.memberTo, 'Husband', 'Wife', 'Spouse');
    const spTe = br.isDivorced
      ? genderWord(br.memberTo, 'Maji Bharta', 'Maji Bharya', 'Ex-Spouse')
      : genderWord(br.memberTo, 'Bharta', 'Bharya', 'Spouse');
    return {
      english: `${base.english}'s ${spEn}`,
      telugu: `${base.telugu} → ${spTe}`,
    };
  };

  for (let i = 0; i < segmentChunks.length; i++) {
    const segList = segmentChunks[i];
    const isEmptySeg = segList.length === 1 && segList[0].up === 0 && segList[0].down === 0;
    const rel = isEmptySeg ? null : formatBloodSegment(segList, parentsOfMember);

    if (i === 0) {
      acc = rel || { english: 'Self', telugu: 'Nenu', isSelf: true };
      continue;
    }

    const bridge = spouseBridges[i - 1];
    const prevBridgeEmptySeg =
      segmentChunks[i - 1].length === 1 &&
      segmentChunks[i - 1][0].up === 0 &&
      segmentChunks[i - 1][0].down === 0;

    if (i === 1 && prevBridgeEmptySeg && rel) {
      acc = formatSpousesBloodRelative(memberA, bridge.memberTo, segList[segList.length - 1].members.at(-1), rel, bridge);
    } else if (i === 1 && prevBridgeEmptySeg && !rel) {
      acc = formatSpousesBloodRelative(memberA, bridge.memberTo, bridge.memberTo, { kind: 'self' }, bridge);
    } else {
      const canCollapseFirst = i === 1 && segmentChunks[0].length === 1;
      const withSpouse = canCollapseFirst
        ? formatRelativeSpouse(memberA, bridge.memberFrom, bridge.memberTo, acc, segmentChunks[0][0].members, bridge)
        : appendSpouseLabel(acc, bridge);

      acc = rel
        ? {
            english: `${withSpouse.english}'s ${rel.english}`,
            telugu: `${withSpouse.telugu} → ${rel.telugu}`,
          }
        : withSpouse;
    }
  }

  return {
    english: acc?.english || 'Extended Relative',
    telugu: acc?.telugu || 'Doorapu Bandhuvu',
    category: 'extended',
  };
}

/**
 * Weighted shortest-path search (Dijkstra) so direct biological blood paths take priority
 * over marriage shortcuts or divorced links of equal hop length.
 */
function findShortestWeightedPath(startId, endId, adj, { allowSpouse = true, allowDivorced = true } = {}) {
  const dist = new Map();
  const prev = new Map();
  const visited = new Set();
  const pq = [{ id: startId, cost: 0, hops: 0 }];
  dist.set(startId, 0);

  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost || a.hops - b.hops);
    const current = pq.shift();

    if (visited.has(current.id)) continue;
    visited.add(current.id);

    if (current.id === endId) {
      const path = [];
      let cursor = endId;
      while (cursor !== undefined) {
        path.unshift(cursor);
        cursor = prev.get(cursor)?.from;
      }
      const edgesSequence = [];
      for (let i = 1; i < path.length; i++) {
        edgesSequence.push(prev.get(path[i]));
      }
      return { path, edgesSequence };
    }

    const neighbors = adj.get(current.id) || [];
    for (const edge of neighbors) {
      if (!allowSpouse && edge.type === 'spouse') continue;
      if (!allowDivorced && edge.isDivorced) continue;

      const nextCost = current.cost + edge.weight;
      if (!dist.has(edge.to) || nextCost < dist.get(edge.to)) {
        dist.set(edge.to, nextCost);
        prev.set(edge.to, { from: current.id, ...edge });
        pq.push({ id: edge.to, cost: nextCost, hops: current.hops + 1 });
      }
    }
  }

  return null;
}

export function findRelationshipBetween(memberAId, memberBId, { members, unions, relationships }) {
  const aId = toId(memberAId);
  const bId = toId(memberBId);

  const activeMembers = (members || [])
    .filter(m => !m.isDeleted)
    .map(m => ({ ...m, id: toId(m.id || m._id) }));

  const memberMap = new Map(activeMembers.map(m => [m.id, m]));
  const memberA = memberMap.get(aId);
  const memberB = memberMap.get(bId);

  if (!memberA || !memberB) {
    return {
      found: false,
      label: 'Member not found',
      englishLabel: 'Member not found',
      teluguLabel: '',
      category: 'none',
      steps: [],
      pathMemberIds: [],
      pathEdgeIds: [],
      pathUnionIds: [],
      alternateRelation: null,
    };
  }

  if (aId === bId) {
    return {
      found: true,
      label: 'Self (Nenu)',
      englishLabel: 'Same Person (Self)',
      teluguLabel: 'Nenu',
      category: 'self',
      degreeCount: 0,
      generationDiff: 0,
      steps: [{ member: memberA, via: 'Selected member', viaTelugu: 'Nenu' }],
      pathMemberIds: [aId],
      pathEdgeIds: [],
      pathUnionIds: [],
      alternateRelation: null,
    };
  }

  const normalizedUnions = (unions || []).map(u => ({
    ...u,
    id: toId(u.id || u._id),
    partner1Id: toId(u.partner1Id),
    partner2Id: toId(u.partner2Id),
  }));
  const unionMap = new Map(normalizedUnions.map(u => [u.id, u]));

  const normalizedRels = (relationships || []).map(r => ({
    ...r,
    id: toId(r.id || r._id),
    unionId: toId(r.unionId),
    singleParentId: toId(r.singleParentId),
    childId: toId(r.childId),
  }));

  // Track parents per child for half-sibling detection
  const parentsOfMember = new Map();
  const addParentRecord = (childId, parentId) => {
    if (!childId || !parentId || !memberMap.has(parentId)) return;
    if (!parentsOfMember.has(childId)) parentsOfMember.set(childId, new Set());
    parentsOfMember.get(childId).add(parentId);
  };

  // Build weighted adjacency graph
  const adj = new Map();
  activeMembers.forEach(m => adj.set(m.id, []));

  const addEdge = (from, to, meta) => {
    if (!adj.has(from) || !adj.has(to) || from === to) return;
    adj.get(from).push({ to, ...meta });
  };

  // Parent-child edges (weighted slightly lower than spouse so blood beats equal-length marriage shortcuts)
  normalizedRels.forEach(r => {
    const child = memberMap.get(r.childId);
    if (!child) return;

    const parentIds = [];
    if (r.singleParentId && memberMap.has(r.singleParentId)) {
      parentIds.push(r.singleParentId);
    } else if (r.unionId) {
      const u = unionMap.get(r.unionId);
      if (u) {
        if (memberMap.has(u.partner1Id)) parentIds.push(u.partner1Id);
        if (memberMap.has(u.partner2Id)) parentIds.push(u.partner2Id);
      }
    }

    const relType = r.relationshipType || 'biological';
    const relCost =
      relType === 'biological'
        ? 1.0
        : relType === 'adoptive'
          ? 1.01
          : relType === 'foster' || relType === 'guardian'
            ? 1.02
            : 1.03; // step

    parentIds.forEach(pId => {
      const parent = memberMap.get(pId);
      addParentRecord(child.id, pId);

      addEdge(child.id, pId, {
        type: 'up',
        weight: relCost,
        relationshipType: relType,
        isDivorced: false,
        relId: `rel_${r.id}`,
        unionId: r.unionId || null,
        viaLabel: genderWord(parent, 'Father', 'Mother', 'Parent'),
        viaTelugu: genderWord(parent, 'Nanna', 'Amma', 'Talli/Tandri'),
      });
      addEdge(pId, child.id, {
        type: 'down',
        weight: relCost,
        relationshipType: relType,
        isDivorced: false,
        relId: `rel_${r.id}`,
        unionId: r.unionId || null,
        viaLabel: genderWord(child, 'Son', 'Daughter', 'Child'),
        viaTelugu: genderWord(child, 'Koduku', 'Koothuru', 'Bidda'),
      });
    });
  });

  // Spouse / union edges
  normalizedUnions.forEach(u => {
    const p1 = memberMap.get(u.partner1Id);
    const p2 = memberMap.get(u.partner2Id);
    if (!p1 || !p2) return;

    const isDiv = u.status === 'divorced' || u.status === 'separated';
    const weight = isDiv ? 1.15 : 1.04;

    const label1 = isDiv ? `Ex-${genderWord(p2, 'Husband', 'Wife', 'Spouse')}` : genderWord(p2, 'Husband', 'Wife', 'Spouse');
    const telugu1 = isDiv ? `Maji ${genderWord(p2, 'Bharta', 'Bharya', 'Spouse')}` : genderWord(p2, 'Bharta', 'Bharya', 'Bharta / Bharya');
    const label2 = isDiv ? `Ex-${genderWord(p1, 'Husband', 'Wife', 'Spouse')}` : genderWord(p1, 'Husband', 'Wife', 'Spouse');
    const telugu2 = isDiv ? `Maji ${genderWord(p1, 'Bharta', 'Bharya', 'Spouse')}` : genderWord(p1, 'Bharta', 'Bharya', 'Bharta / Bharya');

    addEdge(p1.id, p2.id, {
      type: 'spouse',
      weight,
      isDivorced: isDiv,
      relId: null,
      unionId: u.id,
      viaLabel: label1,
      viaTelugu: telugu1,
    });
    addEdge(p2.id, p1.id, {
      type: 'spouse',
      weight,
      isDivorced: isDiv,
      relId: null,
      unionId: u.id,
      viaLabel: label2,
      viaTelugu: telugu2,
    });
  });

  const primarySearch = findShortestWeightedPath(aId, bId, adj, {
    allowSpouse: true,
    allowDivorced: true,
  });

  if (!primarySearch) {
    return {
      found: false,
      label: 'No Direct Connection Found',
      englishLabel: 'No Direct Connection Found',
      teluguLabel: 'Bandhutvam Ledu',
      category: 'none',
      degreeCount: 0,
      generationDiff: 0,
      steps: [],
      pathMemberIds: [],
      pathEdgeIds: [],
      pathUnionIds: [],
      alternateRelation: null,
    };
  }

  const { path: foundPath, edgesSequence } = primarySearch;
  const pathMembers = foundPath.map(id => memberMap.get(id));

  const steps = [{ member: memberA, via: 'Start', viaTelugu: 'Modalu' }];
  const pathEdgeIds = [];
  const pathUnionIds = [];

  edgesSequence.forEach(e => {
    steps.push({
      member: memberMap.get(e.to),
      via: e.viaLabel,
      viaTelugu: e.viaTelugu,
      type: e.type,
    });
    if (e.relId) pathEdgeIds.push(e.relId);
    if (e.unionId) pathUnionIds.push(e.unionId);
  });

  const relation = resolvePathRelationship({
    pathMembers,
    edgesSequence,
    parentsOfMember,
  });

  // Compute signed generation difference along the path (positive = B is older generation than A)
  const generationDiff = edgesSequence.reduce((acc, e) => {
    if (e.type === 'up') return acc + 1;
    if (e.type === 'down') return acc - 1;
    return acc;
  }, 0);

  // If primary path used a spouse/marriage bridge, also check if a pure blood connection exists (e.g., cousin marriage / Menarikam)
  let alternateRelation = null;
  if (edgesSequence.some(e => e.type === 'spouse')) {
    const pureBloodSearch = findShortestWeightedPath(aId, bId, adj, {
      allowSpouse: false,
      allowDivorced: false,
    });
    if (pureBloodSearch) {
      const altMembers = pureBloodSearch.path.map(id => memberMap.get(id));
      const altRel = resolvePathRelationship({
        pathMembers: altMembers,
        edgesSequence: pureBloodSearch.edgesSequence,
        parentsOfMember,
      });
      alternateRelation = {
        englishLabel: altRel.english,
        teluguLabel: altRel.telugu,
        label: `${altRel.english} (${altRel.telugu})`,
        degreeCount: pureBloodSearch.edgesSequence.length,
      };
    }
  }

  return {
    found: true,
    englishLabel: relation.english,
    teluguLabel: relation.telugu,
    label: `${relation.english} (${relation.telugu})`,
    category: relation.category || 'blood',
    degreeCount: edgesSequence.length,
    generationDiff,
    steps,
    pathMemberIds: foundPath,
    pathEdgeIds: Array.from(new Set(pathEdgeIds)),
    pathUnionIds: Array.from(new Set(pathUnionIds)),
    alternateRelation,
  };
}
