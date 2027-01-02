const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, "index.html must contain the app script");
const defaultDsl = script.match(/const defaultDsl = `([\s\S]*?)`;/)?.[1];
assert.ok(defaultDsl, "the app must define its default Playbook DSL");
const rolesText = script.match(/const roleNames = (\[[^\]]+\]);/)?.[1];
assert.ok(rolesText, "the app must define its stable Role names");
const coreStart = script.indexOf("    function parseDsl(source)");
const coreEnd = script.indexOf("    function nearestRole(position,", coreStart);
assert.ok(coreStart >= 0 && coreEnd > coreStart, "the app must expose its model functions in the script");
const modelSource = script.slice(coreStart, coreEnd);
const roleNames = JSON.parse(rolesText);

function createModel(source = modelSource) {
  return new Function("roleNames", `${source}\nreturn { parseDsl, serializeDsl, analyzePlaybook, updateStepPass, clampCoordinate };`)(roleNames);
}

test("default and Formation-only Playbooks round-trip through the DSL", () => {
  const model = createModel();
  const playbook = model.parseDsl(defaultDsl);
  const serialized = model.serializeDsl(playbook);

  assert.equal(playbook.name, "40s box flat d");
  assert.equal(playbook.steps.length, 2);
  assert.equal(model.serializeDsl(model.parseDsl(serialized)), serialized);

  const formationOnly = model.parseDsl(model.serializeDsl({
    name: "formation only",
    formation: playbook.formation,
    steps: []
  }));
  assert.equal(formationOnly.steps.length, 0);
});

test("DSL coordinates are integers and field edits round to the nearest unit", () => {
  const model = createModel();
  const playbook = model.parseDsl(defaultDsl);

  assert.throws(() => model.parseDsl(defaultDsl.replace("A.L1 10 75", "A.L1 10.5 75")), /whole-number/);
  assert.throws(() => model.parseDsl(defaultDsl.replace("A.L1 RUN 12 56", "A.L1 RUN 12.5 56")), /integer x/);
  assert.equal(model.clampCoordinate(12.5), 13);
  assert.equal(model.clampCoordinate(-0.5), 0);
  assert.equal(model.clampCoordinate(100.5), 100);

  const fractional = {
    ...playbook,
    formation: {
      ...playbook.formation,
      positions: { ...playbook.formation.positions }
    }
  };
  fractional.formation.positions["A.L1"] = { x: 10.6, y: 21.4 };
  const serialized = model.serializeDsl(fractional);
  assert.match(serialized, /^A\.L1 11 21$/m);
  assert.doesNotMatch(serialized, /\d+\.\d+/);
});

test("a Step supports ordered PASS chains after simultaneous RUN actions", () => {
  const model = createModel();
  const playbook = model.parseDsl(defaultDsl);
  const chain = model.parseDsl(model.serializeDsl({
    name: "pass chain",
    formation: playbook.formation,
    steps: [{
      actions: [
        { role: "A.L2", type: "RUN", x: 20, y: 60 },
        { role: "A.L2", type: "PASS", receiver: "A.R2" },
        { role: "A.R2", type: "PASS", receiver: "A.L3" }
      ],
      event: { type: "TOUCH", holder: "A.L3" }
    }]
  }));

  const result = model.analyzePlaybook(chain);
  assert.deepEqual(result.frames[0].passes.map(pass => pass.role), ["A.L2", "A.R2"]);
  assert.equal(result.routes.filter(route => route.type === "PASS").length, 2);
  const edited = model.updateStepPass(chain, 0, -2, "A.R1");
  assert.deepEqual(
    edited.steps[0].actions.filter(action => action.type === "PASS").map(action => action.receiver),
    ["A.R2", "A.L3", "A.R1"]
  );
  assert.throws(() => model.parseDsl(model.serializeDsl({
    ...chain,
    steps: [{
      ...chain.steps[0],
      actions: [
        chain.steps[0].actions[1],
        { role: "A.L1", type: "PASS", receiver: "A.L3" }
      ]
    }]
  })), /A.R2 must hold the ball to PASS/);
});

test("the sixth Touch switches possession and resets the touch count", () => {
  const model = createModel();
  const formation = model.parseDsl(defaultDsl).formation;
  const sixthTouchDsl = model.serializeDsl({
    name: "sixth touch",
    formation: { ...formation, touches: 5 },
    steps: [{ actions: [], event: { type: "TOUCH", holder: "D.L1" } }]
  });
  const outcome = model.analyzePlaybook(model.parseDsl(sixthTouchDsl));

  assert.equal(outcome.possession, "D");
  assert.equal(outcome.touches, 0);
  assert.equal(outcome.holder, "D.L1");
  assert.throws(() => model.parseDsl(model.serializeDsl({
    name: "invalid sixth touch",
    formation: { ...formation, touches: 5 },
    steps: [{ actions: [], event: { type: "TOUCH", holder: "A.L1" } }]
  })), /Event holder must belong to team D/);
});

test("Try and Turnover switch possession and reset the touch count", () => {
  const model = createModel();
  const formation = model.parseDsl(defaultDsl).formation;

  for (const type of ["TRY", "TURNOVER"]) {
    const playbook = model.parseDsl(model.serializeDsl({
      name: type,
      formation: { ...formation, touches: 3 },
      steps: [{ actions: [], event: { type, holder: "D.L1" } }]
    }));
    const outcome = model.analyzePlaybook(playbook);
    assert.equal(outcome.possession, "D");
    assert.equal(outcome.touches, 0);
  }
});

test("saved Formations migrate to Formation-only Playbooks without deleting legacy data", () => {
  const model = createModel();
  const migrationStart = script.indexOf("    let savedPlaybooks = {};");
  const migrationEnd = script.indexOf("    function parseDsl(source)", migrationStart);
  const migrationSource = script.slice(migrationStart, migrationEnd);
  const oldKey = "touchiq.savedFormations";
  const newKey = "touchiq.savedPlaybooks";
  const legacyData = JSON.stringify({
    "old formation": model.parseDsl(defaultDsl).formation
  });
  const stored = new Map([[oldKey, legacyData]]);
  const storage = {
    getItem: key => stored.get(key) || null,
    setItem: (key, value) => stored.set(key, value)
  };
  const loadSaved = new Function(
    "localStorage",
    "savedPlaybooksKey",
    "savedFormationsKey",
    "serializeDsl",
    "status",
    `${migrationSource}\nreturn savedPlaybooks;`
  );

  const saved = loadSaved(storage, newKey, oldKey, model.serializeDsl, { textContent: "" });
  const migrated = model.parseDsl(saved["old formation"]);

  assert.equal(migrated.name, "old formation");
  assert.equal(migrated.steps.length, 0);
  assert.equal(stored.get(oldKey), legacyData);
  assert.equal(stored.get(newKey), JSON.stringify(saved));
});
