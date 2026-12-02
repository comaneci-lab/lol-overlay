const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createElement() {
    return {
        children: [],
        listeners: {},
        classList: {
            add() {},
            remove() {},
            toggle() {}
        },
        append(...elements) { this.children.push(...elements); },
        appendChild(element) { this.children.push(element); return element; },
        addEventListener(type, listener) { this.listeners[type] = listener; },
        replaceChildren(...elements) { this.children = elements; },
        setAttribute() {}
    };
}

function findByClass(element, className) {
    if (element.className === className) return element;
    for (const child of element.children ?? []) {
        const found = findByClass(child, className);
        if (found) return found;
    }
    return null;
}

function createOverlay() {
    const canvas = createElement();
    const confirmationMessages = [];
    let confirmResult = true;
    let gameResponse = { ok: true, data: { allPlayers: [] } };
    let gameHttpOk = true;
    const stored = new Map([
        ["lol-overlay.champion-skills.lineup", JSON.stringify({
            ORDER: { TOP: "Ahri" },
            CHAOS: {}
        })]
    ]);
    const responseFor = url => {
        if (url === "/allgamedata") {
            return gameResponse;
        }
        if (url === "/champions") {
            return { ok: true, data: { data: {
                Ahri: { id: "Ahri", name: "Ahri", tags: ["Mage"] },
                Lux: { id: "Lux", name: "Lux", tags: ["Mage"] }
            } } };
        }
        if (url === "/champion/Ahri") {
            return { ok: true, data: { data: {
                Ahri: { name: "Ahri", spells: [] }
            } } };
        }
        if (url === "/champion/Lux") {
            return { ok: true, data: { data: {
                Lux: { name: "Lux", spells: [] }
            } } };
        }
        throw new Error(`unexpected request: ${url}`);
    };
    const context = vm.createContext({
        document: {
            getElementById: () => canvas,
            createElement
        },
        window: {
            setInterval() {},
            confirm(message) {
                confirmationMessages.push(message);
                return confirmResult;
            }
        },
        localStorage: {
            getItem(key) { return stored.get(key) ?? null; },
            setItem(key, value) { stored.set(key, value); }
        },
        fetch: async url => ({
            ok: url !== "/allgamedata" || gameHttpOk,
            status: 503,
            json: async () => responseFor(url)
        }),
        console: { error() {} },
        setInterval() {}
    });
    const source = fs.readFileSync(
        path.join(__dirname, "..", "js", "LoL_ChampionSkills.js"),
        "utf8"
    );
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", "LoL_Api.js"), "utf8"), context);
    vm.runInContext(source, context);
    return {
        canvas,
        context,
        stored,
        confirmationMessages,
        setGameResponse(value) { gameResponse = value; },
        setGameHttpOk(value) { gameHttpOk = value; },
        setConfirmResult(value) { confirmResult = value; }
    };
}

test("manual mode can reset all champions, while an active live board cannot", async () => {
    const { canvas, context, stored, confirmationMessages, setConfirmResult } = createOverlay();
    await new Promise(resolve => setImmediate(resolve));

    const manualResetButton = findByClass(canvas, "champion-skills-reset");
    assert.ok(manualResetButton);
    assert.equal(manualResetButton.textContent, "リセット");
    assert.deepEqual(
        canvas.children[0].children[0].children.map(element => element.className),
        [
            "champion-skills-mode-label",
            "champion-skills-setup-toggle",
            "champion-skills-reset",
            "champion-skills-description-toggle"
        ]
    );
    assert.equal(vm.runInContext("championSkillsCurrentMode", context), "manual");

    setConfirmResult(false);
    await manualResetButton.listeners.click();
    assert.equal(
        JSON.parse(stored.get("lol-overlay.champion-skills.lineup")).ORDER.TOP,
        "Ahri"
    );

    setConfirmResult(true);
    await manualResetButton.listeners.click();
    assert.deepEqual(confirmationMessages, [
        "全チャンピオンの設定をリセットします。よろしいですか？",
        "全チャンピオンの設定をリセットします。よろしいですか？"
    ]);
    const lineup = JSON.parse(stored.get("lol-overlay.champion-skills.lineup"));
    for (const team of ["ORDER", "CHAOS"]) {
        for (const role of ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]) {
            assert.equal(lineup[team][role], null);
        }
    }
    assert.equal(
        vm.runInContext("championSkillsSetupNotice", context),
        "全チャンピオンをリセットしました"
    );

    vm.runInContext(
        'renderChampionSkillsBoard(createChampionSkillsManualTeams(), "live")',
        context
    );
    assert.equal(findByClass(canvas, "champion-skills-reset"), null);
});

test("game end preserves the lineup in editable manual mode until the next game", async () => {
    const overlay = createOverlay();
    await new Promise(resolve => setImmediate(resolve));
    vm.runInContext(
        'renderChampionSkillsBoard(createChampionSkillsManualTeams(), "live")',
        overlay.context
    );
    overlay.setGameResponse({ ok: true, data: {
        allPlayers: [],
        events: { Events: [
            { EventID: 1, EventName: "GameStart", EventTime: 0 },
            { EventID: 2, EventName: "GameEnd", EventTime: 30 }
        ] }
    } });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "manual");
    assert.ok(findByClass(overlay.canvas, "champion-skills-reset"));
    assert.ok(findByClass(overlay.canvas, "champion-skills-manual-edit"));
    assert.equal(
        JSON.parse(overlay.stored.get("lol-overlay.champion-skills.lineup")).ORDER.TOP,
        "Ahri"
    );

    overlay.setGameResponse({ ok: false });
    overlay.setGameHttpOk(false);
    await vm.runInContext("updateChampionSkills()", overlay.context);
    await vm.runInContext("updateChampionSkills()", overlay.context);
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "manual");
    assert.equal(
        vm.runInContext("championSkillsAwaitingNextGameStart", overlay.context),
        true
    );

    overlay.setGameHttpOk(true);
    overlay.setGameResponse({ ok: true, data: {
        allPlayers: [{ team: "ORDER", position: "TOP", championName: "Ahri" }],
        events: { Events: [
            { EventID: 1, EventName: "GameStart", EventTime: 0 }
        ] }
    } });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "live");
    assert.equal(
        vm.runInContext("championSkillsAwaitingNextGameStart", overlay.context),
        false
    );
});

test("empty or malformed player data does not end the live board", async () => {
    const overlay = createOverlay();
    await new Promise(resolve => setImmediate(resolve));
    vm.runInContext(
        'renderChampionSkillsBoard(createChampionSkillsManualTeams(), "live")',
        overlay.context
    );
    overlay.setGameResponse({ ok: true, data: {} });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "live");
    overlay.setGameResponse({ ok: true, data: { allPlayers: [] } });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "live");
});

test("the next GameStart switches the finished live board to manual mode", async () => {
    const overlay = createOverlay();
    await new Promise(resolve => setImmediate(resolve));
    vm.runInContext(
        'renderChampionSkillsBoard(createChampionSkillsManualTeams(), "live")',
        overlay.context
    );
    overlay.setGameResponse({ ok: true, data: {
        allPlayers: [],
        events: { Events: [{ EventID: 1, EventName: "GameStart", EventTime: 0 }] }
    } });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    overlay.setGameResponse({ ok: false });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "live");

    overlay.setGameResponse({ ok: true, data: {
        allPlayers: [],
        events: { Events: [
            { EventID: 1, EventName: "GameStart", EventTime: 0 }
        ] }
    } });
    await vm.runInContext("updateChampionSkills()", overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "manual");
});

test("champion change button edits the lineup after GameEnd", async () => {
    const overlay = createOverlay();
    await new Promise(resolve => setImmediate(resolve));
    vm.runInContext(
        'renderChampionSkillsBoard(createChampionSkillsManualTeams(), "live")',
        overlay.context
    );
    overlay.setGameResponse({ ok: true, data: {
        allPlayers: [],
        events: { Events: [
            { EventID: 1, EventName: "GameStart", EventTime: 0 },
            { EventID: 2, EventName: "GameEnd", EventTime: 30 }
        ] }
    } });
    await vm.runInContext("updateChampionSkills()", overlay.context);

    const changeButton = findByClass(overlay.canvas, "champion-skills-manual-edit");
    assert.ok(changeButton);
    await changeButton.listeners.click();
    assert.deepEqual(
        JSON.parse(JSON.stringify(vm.runInContext("championSkillsPickerTarget", overlay.context))),
        { team: "ORDER", role: "TOP" }
    );
    await vm.runInContext('setChampionSkillsManualSelection("Lux")', overlay.context);
    assert.equal(vm.runInContext("championSkillsCurrentMode", overlay.context), "manual");
    const lineup = JSON.parse(overlay.stored.get("lol-overlay.champion-skills.lineup"));
    assert.equal(lineup.ORDER.TOP, "Lux");
});
