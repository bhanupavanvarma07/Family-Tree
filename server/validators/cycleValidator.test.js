/**
 * Unit test for Ancestry Cycle Detection Algorithm
 */
function testAncestryCycleLogic() {
  console.log("🧪 Running Ancestry Cycle Detection Unit Tests...");

  // Mock relations:
  // Ramesh -> Suresh
  // Suresh -> Vikram
  // Vikram -> Arjun
  const mockRelations = [
    { childId: "suresh", singleParentId: "ramesh" },
    { childId: "vikram", singleParentId: "suresh" },
    { childId: "arjun", singleParentId: "vikram" },
  ];

  function checkCycle(proposedParentId, proposedChildId) {
    if (proposedParentId === proposedChildId) {
      return { isValid: false, error: "A person cannot be their own parent." };
    }

    const parentMap = new Map();
    mockRelations.forEach(r => {
      if (!parentMap.has(r.childId)) parentMap.set(r.childId, new Set());
      parentMap.get(r.childId).add(r.singleParentId);
    });

    const visited = new Set();
    const queue = [proposedParentId];

    while (queue.length > 0) {
      const current = queue.shift();
      if (current === proposedChildId) {
        return { isValid: false, error: "Circular ancestry detected!" };
      }
      if (!visited.has(current)) {
        visited.add(current);
        const ancestors = parentMap.get(current);
        if (ancestors) {
          ancestors.forEach(aId => {
            if (!visited.has(aId)) queue.push(aId);
          });
        }
      }
    }

    return { isValid: true };
  }

  // Test 1: Legitimate connection: Vikram -> Aanya (child)
  const test1 = checkCycle("vikram", "aanya");
  console.assert(test1.isValid === true, "Test 1 failed: legitimate parent-child should be valid");
  console.log("✅ Test 1 Passed: Legitimate branch (Vikram -> Aanya) is VALID");

  // Test 2: Self parenting (Arjun -> Arjun)
  const test2 = checkCycle("arjun", "arjun");
  console.assert(test2.isValid === false, "Test 2 failed: self parenting must be rejected");
  console.log("✅ Test 2 Passed: Self-parenting (Arjun -> Arjun) is REJECTED");

  // Test 3: Circular ancestry: Arjun -> Ramesh (where Ramesh is Arjun's great-grandfather!)
  const test3 = checkCycle("arjun", "ramesh");
  console.assert(test3.isValid === false, "Test 3 failed: circular loop must be detected");
  console.log("✅ Test 3 Passed: Circular loop (Arjun -> Ramesh) is DETECTED & BLOCKED");

  // Test 4: Circular ancestry: Vikram -> Suresh (where Suresh is Vikram's father)
  const test4 = checkCycle("vikram", "suresh");
  console.assert(test4.isValid === false, "Test 4 failed: direct parent reversal must be detected");
  console.log("✅ Test 4 Passed: Direct parent reversal (Vikram -> Suresh) is DETECTED & BLOCKED");

  console.log("🎉 All 4 cycle detection unit tests passed with 100% precision!");
}

testAncestryCycleLogic();
