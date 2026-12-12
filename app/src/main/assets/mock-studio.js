(() => {
  "use strict";

  const MODULES = [
    { id: "01", name: "Thermal Engineering", topics: [["01","IC Engines"],["02","Laws of Thermodynamics"],["03","Air Standard Cycles"],["04","Heat Transfer"],["05","Air Compressors"]] },
    { id: "02", name: "Fluid Mechanics & Hydraulic Machinery", topics: [["01","Hydraulic Pumps"],["02","Fluid Statics & Pressure"],["03","Fluid Properties"],["04","Dynamics & Flow Measurement"]] },
    { id: "03", name: "Engineering Mechanics", topics: [["01","Force Systems & Equilibrium"],["02","Moment of Inertia & CG"],["03","Friction & Inclined Planes"]] },
    { id: "04", name: "Welding", topics: [["01","Modern & Special Welding"],["02","Arc Welding & Polarity"],["03","Gas Welding & Flames"],["04","Weld Defects & NDT"]] },
    { id: "05", name: "Material Science", topics: [["01","Mechanical Properties & Testing"],["02","Steels, Cast Iron & Alloy Classification"],["03","Heat Treatment"]] },
    { id: "06", name: "Grinding & Finishing Processes", topics: [["01","Grinding Wheels"],["02","Surface Coatings & Electrochemistry"],["03","Grinding Machines"]] },
    { id: "07", name: "Industrial Management", topics: [["01","PPC & Forecasting"],["02","Inventory Control"],["03","Material Handling"]] },
    { id: "08", name: "Machining", topics: [["01","Lathe Construction & Operations"],["02","Milling, Drilling & Gears"],["03","Cutting Fluids & Tool Wear"]] },
    { id: "09", name: "Metrology", topics: [["01","Angular & Linear Measurement"],["02","Optical Metrology & Interferometry"],["03","Comparators & Surface Roughness"]] },
    { id: "10", name: "Strength of Materials", topics: [["01","Beams, SFD & BMD"],["02","Torsion of Shafts"],["03","Stress, Strain & Hooke's Law"]] }
  ];
  const GENERAL = [
    { code: "100100", name: "General Awareness", aliases: ["general awareness","current affairs","general knowledge"] },
    { code: "140100", name: "Physics & Chemistry", aliases: ["physics","chemistry","physics & chemistry","general science"] },
    { code: "410100", name: "Basics of Computers & Applications", aliases: ["computer","computers","basics of computers & applications","computer applications"] },
    { code: "320100", name: "Basics of Environment & Pollution Control", aliases: ["environment","pollution","basics of environment & pollution control"] }
  ];
  const EXCLUDED = { code: "529900", topic: "Out of Syllabus (Excluded Domain)", subtopic: "Excluded Domain" };
  const EXCLUDED_HINTS = ["theory of machines","governor","flywheel","vibration","cam","machine design","bolts","rivets","bearings","clutches","brakes","casting","forging","rolling","sheet metal forming","hydraulic turbine","pelton","francis","kaplan","steam nozzle","rankine","psychrometry","simplex","linear programming"];
  const PAGE_SIZE = 20;

  const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const allCodes = () => [
    ...GENERAL.map(x => ({ code:x.code, topic:x.name, subtopic:"General" })),
    ...MODULES.flatMap(m => [{ code:`52${m.id}00`, topic:m.name, subtopic:"General / Mixed" }, ...m.topics.map(([u,n]) => ({ code:`52${m.id}${u}`, topic:m.name, subtopic:n }))]),
    EXCLUDED
  ];
  const codeIndex = new Map(allCodes().map(x => [x.code, x]));

  function moduleFromText(value) {
    const text = norm(value);
    const aliases = [
      ["01", ["thermal engineering","thermodynamics","thermodynamic","thermometry","thermal","zeroth law","first law","second law","entropy","steady flow energy"]],
      ["02", ["fluid mechanics","hydraulic machinery","fluid properties","fluid statics","fluid mechanics"]],
      ["03", ["engineering mechanics","force systems","moment of inertia","friction and inclined"]],
      ["04", ["welding","weld defects"]],
      ["05", ["material science","cast iron","heat treatment","metallurgy"]],
      ["06", ["grinding","finishing processes","surface coatings"]],
      ["07", ["industrial management","inventory control","production planning"]],
      ["08", ["machining","lathe operations","milling","cutting fluids"]],
      ["09", ["metrology","measurement","comparators","surface roughness"]],
      ["10", ["strength of materials","torsion of shafts","bending moment","stress strain"]]
    ];
    for (const [id, words] of aliases) if (words.some(word => text.includes(norm(word)))) return MODULES.find(m => m.id === id);
    return MODULES.find(m => text.includes(norm(m.name)));
  }
  function microTopicFor(module, q) {
    const source = norm(`${q.subtopic || ""} ${q.topic || ""} ${q.question || ""}`);
    const raw = norm(q.subtopic || q.micro_topic || q.topic || "");
    const direct = raw ? module.topics.find(([, name]) => raw.includes(norm(name)) || norm(name).includes(raw)) : null;
    if (direct) return direct;
    if (module.id === "01") {
      const rules = [
        ["03", ["otto cycle","diesel cycle","dual cycle","brayton","carnot","air standard cycle"]],
        ["01", ["internal combustion","i c engine","ic engine","diesel engine","spark ignition","compression ignition","valve timing","ignition delay","knocking"]],
        ["02", ["thermodynamic","thermometry","zeroth law","first law","second law","entropy","ideal gas","reversible gas","steady flow energy","sfee","kelvin planck","clausius","phase rule","energy storage","temperature","heat engine"]],
        ["04", ["heat transfer","conduction","convection","radiation","black body","stefan boltzmann"]],
        ["05", ["air compressor","compressor","intercooling","clearance volume","volumetric efficiency"]]
      ];
      for (const [id, words] of rules) if (words.some(word => source.includes(norm(word)))) return module.topics.find(([microId]) => microId === id);
    }
    const match = module.topics.find(([, name]) => source.includes(norm(name)));
    return match || null;
  }
  function resolveClassification(q, doc = {}, selectedCategory = "auto") {
    const rawTopic = String(q.topic || q.module || "").trim();
    const rawSubtopic = String(q.subtopic || q.micro_topic || "").trim();
    const explicit = String(q.code || "").trim();
    const context = [doc.title, doc.subject, rawTopic, rawSubtopic, q.question].filter(Boolean).join(" ");
    const combined = norm(`${rawTopic} ${rawSubtopic} ${q.question || ""}`);
    if (explicit === EXCLUDED.code || EXCLUDED_HINTS.some(h => combined.includes(norm(h)))) return { ...EXCLUDED, section:"Excluded Domain" };
    if (explicit && !/^\d{6}$/.test(explicit)) throw new Error(`code “${explicit}” must contain exactly 6 digits`);
    if (explicit && !codeIndex.has(explicit)) throw new Error(`code ${explicit} is not in the blueprint registry`);
    const chosenModule = selectedCategory !== "auto" ? MODULES.find(m => `52${m.id}` === selectedCategory) : moduleFromText(context);
    const chosenGeneral = selectedCategory !== "auto" ? GENERAL.find(g => g.code === selectedCategory) : null;
    if (selectedCategory !== "auto" && !chosenModule && !chosenGeneral && selectedCategory !== "529900") throw new Error("Select a known syllabus category, or use auto-detect.");
    if (explicit) {
      const found = codeIndex.get(explicit);
      if (chosenModule && found.code !== EXCLUDED.code && found.topic !== chosenModule.name) throw new Error(`code ${explicit} belongs to “${found.topic}”, not the selected “${chosenModule.name}” category`);
      if (chosenGeneral && found.code !== chosenGeneral.code) throw new Error(`code ${explicit} does not belong to the selected “${chosenGeneral.name}” category`);
      const rawModule = moduleFromText(rawTopic);
      const topicNorm = norm(rawTopic), foundNorm = norm(found.topic);
      if (!chosenModule && !chosenGeneral && rawModule && rawModule.name !== found.topic) throw new Error(`code ${explicit} belongs to “${found.topic}”, not “${rawTopic}”`);
      if (!chosenModule && !chosenGeneral && rawTopic && !rawModule && !topicNorm.includes(foundNorm) && !foundNorm.includes(topicNorm) && found.code !== EXCLUDED.code) throw new Error(`code ${explicit} belongs to “${found.topic}”, not “${rawTopic}”`);
      const rawSubtopicIsBlueprintTopic = chosenModule && chosenModule.topics.some(([, name]) => norm(name) === norm(rawSubtopic) || norm(name).includes(norm(rawSubtopic)) || norm(rawSubtopic).includes(norm(name)));
      if (rawSubtopic && found.code !== EXCLUDED.code && (!chosenModule || rawSubtopicIsBlueprintTopic) && !["General", "General / Mixed"].includes(found.subtopic) && !norm(found.subtopic).includes(norm(rawSubtopic)) && !norm(rawSubtopic).includes(norm(found.subtopic))) throw new Error(`code ${explicit} is for “${found.subtopic}”, not “${rawSubtopic}”`);
      return { ...found, section: found.code.startsWith("52") ? "Technical Abilities" : "General Abilities" };
    }
    if (selectedCategory === "529900") return { ...EXCLUDED, section:"Excluded Domain" };
    if (chosenGeneral) return { code:chosenGeneral.code, topic:chosenGeneral.name, subtopic:"General", section:"General Abilities" };
    if (chosenModule) {
      const micro = microTopicFor(chosenModule, q);
      if (!micro) return { code:`52${chosenModule.id}00`, topic:chosenModule.name, subtopic:"General / Mixed", section:"Technical Abilities" };
      return { code:`52${chosenModule.id}${micro[0]}`, topic:chosenModule.name, subtopic:micro[1], section:"Technical Abilities" };
    }
    const topicN = norm(rawTopic);
    const general = GENERAL.find(g => [g.name, ...g.aliases].some(a => norm(a) === topicN || (topicN && norm(a).includes(topicN))));
    if (general) return { code:general.code, topic:general.name, subtopic:"General", section:"General Abilities" };
    const module = moduleFromText(rawTopic) || MODULES.find(m => norm(m.name) === topicN || (topicN && (norm(m.name).includes(topicN) || topicN.includes(norm(m.name)))));
    if (!module) {
      if (norm(rawTopic).includes("out of syllabus") || norm(rawTopic).includes("excluded")) return { ...EXCLUDED, section:"Excluded Domain" };
      throw new Error(`topic “${rawTopic || "(missing)"}” is not a registered module. Use a blueprint module name or a valid 6-digit code.`);
    }
    const subN = norm(rawSubtopic);
    if (!subN || ["general","mixed","general mixed","general miscellaneous","miscellaneous","module level"].includes(subN) || subN === norm(module.name)) return { code:`52${module.id}00`, topic:module.name, subtopic:"General / Mixed", section:"Technical Abilities" };
    const micro = module.topics.find(([,name]) => norm(name) === subN || norm(name).includes(subN) || subN.includes(norm(name)));
    if (!micro) throw new Error(`micro-topic “${rawSubtopic}” is not in the ${module.name} registry. Use one from the code registry, or leave subtopic blank for module-level questions.`);
    return { code:`52${module.id}${micro[0]}`, topic:module.name, subtopic:micro[1], section:"Technical Abilities" };
  }

  function stripYamlComment(text) {
    let quote = "", escaped = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (escaped) { escaped = false; continue; }
      if (c === "\\" && quote === '"') { escaped = true; continue; }
      if ((c === '"' || c === "'") && (!quote || quote === c)) { quote = quote ? "" : c; continue; }
      if (c === "#" && !quote && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i).trimEnd();
    }
    return text.trimEnd();
  }
  function splitKeyValue(text) {
    let quote = "", escaped = false, depth = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (escaped) { escaped = false; continue; }
      if (c === "\\" && quote === '"') { escaped = true; continue; }
      if ((c === '"' || c === "'") && (!quote || quote === c)) { quote = quote ? "" : c; continue; }
      if (!quote && (c === "[" || c === "{")) depth++;
      if (!quote && (c === "]" || c === "}")) depth--;
      if (!quote && depth === 0 && c === ":") return [text.slice(0, i).trim(), text.slice(i + 1).trim()];
    }
    return null;
  }
  function parseYamlScalar(raw) {
    const s = raw.trim();
    if (!s) return "";
    if (s[0] === '"') {
      const end = quotedScalarEnd(s);
      const tail = end >= 0 ? s.slice(end + 1).trim() : "";
      try { return JSON.parse(end >= 0 ? s.slice(0, end + 1) : s) + tail; } catch (_) { return s.slice(1, end >= 0 ? end : -1) + tail; }
    }
    if (s[0] === "'") {
      const end = quotedScalarEnd(s);
      return (end >= 0 ? s.slice(1, end) + s.slice(end + 1).trim() : s.slice(1)).replace(/''/g, "'");
    }
    if (s === "null" || s === "~") return null;
    if (/^(true|false)$/i.test(s)) return s.toLowerCase() === "true";
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
    if (s.startsWith("[") && s.endsWith("]")) return s.slice(1, -1).split(",").map(x => parseYamlScalar(x)).filter(x => x !== "");
    if (s.startsWith("{") && s.endsWith("}")) {
      try { return JSON.parse(s.replace(/([{,]\s*)([A-Za-z_][\w-]*)(\s*:)/g, '$1"$2"$3')); } catch (_) {}
    }
    return s;
  }
  function quotedScalarEnd(value) {
    const quote = value[0];
    if (quote !== "'" && quote !== '"') return -1;
    for (let i = 1; i < value.length; i++) {
      const c = value[i];
      if (quote === '"' && c === "\\") { i++; continue; }
      if (quote === "'" && c === "'" && value[i + 1] === "'") { i++; continue; }
      if (c === quote) return i;
    }
    return -1;
  }
  function isQuotedScalarClosed(value) {
    const end = quotedScalarEnd(value);
    if (end < 0) return false;
    const tail = value.slice(end + 1).trim();
    return !tail || tail.startsWith("#") || tail === "]";
  }
  function parseYaml(text) {
    const source = String(text).replace(/^\uFEFF/, "");
    if (/^\s*[\[{]/.test(source)) return JSON.parse(source);
    const lines = source.replace(/\r/g, "").split("\n").map((line, index) => {
      const raw = line.replace(/^[\t ]+/, prefix => prefix.replace(/\t/g, "  "));
      return { raw, index, indent:(raw.match(/^ */) || [""])[0].length, text:stripYamlComment(raw.trim()) };
    }).filter(x => x.text && x.text !== "---" && x.text !== "...");
    let cursor = 0;
    function blockScalar(parentIndent, marker) {
      const parts = [];
      while (cursor < lines.length && lines[cursor].indent > parentIndent) { parts.push(lines[cursor].raw.trim()); cursor++; }
      return marker[0] === ">" ? parts.join(" ").trim() : parts.join("\n").trim();
    }
    function valueAfter(raw, parentIndent) {
      if (raw === ">" || raw === ">-" || raw === ">+" || raw === "|" || raw === "|-" || raw === "|+") return blockScalar(parentIndent, raw);
      if (raw && (raw[0] === "'" || raw[0] === '"') && !isQuotedScalarClosed(raw)) {
        let combined = raw;
        const firstLine = Math.max(0, cursor - 1);
        while (cursor < lines.length && lines[cursor].indent > parentIndent && !isQuotedScalarClosed(combined)) {
          combined += ` ${lines[cursor].raw.trim()}`;
          cursor++;
        }
        if (!isQuotedScalarClosed(combined)) throw new Error(`line ${lines[firstLine].index + 1}: multiline quoted text is not closed; use >- for long question or explanation text`);
        return parseYamlScalar(stripYamlComment(combined));
      }
      if (raw) return parseYamlScalar(raw);
      if (cursor < lines.length && (lines[cursor].indent > parentIndent || (lines[cursor].indent === parentIndent && lines[cursor].text.startsWith("-")))) return parseBlock(lines[cursor].indent);
      return null;
    }
    function parseMap(indent, target = {}) {
      while (cursor < lines.length && lines[cursor].indent === indent && !lines[cursor].text.startsWith("-")) {
        const line = lines[cursor++], pair = splitKeyValue(line.text);
        if (!pair) throw new Error(`line ${line.index + 1}: expected key: value`);
        const key = String(parseYamlScalar(pair[0]));
        target[key] = valueAfter(pair[1], indent);
      }
      return target;
    }
    function parseBlock(indent) {
      if (cursor >= lines.length) return null;
      if (!lines[cursor].text.startsWith("-")) return parseMap(indent);
      const list = [];
      while (cursor < lines.length && lines[cursor].indent === indent && lines[cursor].text.startsWith("-")) {
        const line = lines[cursor++], rest = line.text.slice(1).trim();
        if (!rest) { list.push(cursor < lines.length && lines[cursor].indent > indent ? parseBlock(lines[cursor].indent) : null); continue; }
        const pair = splitKeyValue(rest);
        if (!pair) { list.push(parseYamlScalar(rest)); continue; }
        const item = {};
        item[String(parseYamlScalar(pair[0]))] = valueAfter(pair[1], indent + 2);
        if (cursor < lines.length && lines[cursor].indent > indent && !lines[cursor].text.startsWith("-")) parseMap(lines[cursor].indent, item);
        list.push(item);
      }
      return list;
    }
    const parsed = lines.length ? parseBlock(lines[0].indent) : {};
    if (cursor < lines.length) throw new Error(`line ${lines[cursor].index + 1}: indentation could not be parsed`);
    return parsed;
  }

  function parseInput(text) {
    const doc = parseYaml(text);
    const questions = Array.isArray(doc) ? doc : doc?.questions;
    if (!Array.isArray(questions)) throw new Error("Expected a top-level questions: list (or a JSON array of questions).");
    return { doc: Array.isArray(doc) ? {} : doc, questions };
  }

  function normalizeQuestion(raw, doc, selectedCategory = "auto") {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("each question must be a mapping/object");
    const classification = resolveClassification(raw, doc, selectedCategory);
    const question = String(raw.question ?? raw.prompt ?? "").trim();
    if (!question) throw new Error("question text is missing");
    let options = raw.options;
    if (options && !Array.isArray(options) && typeof options === "object") options = [options.A, options.B, options.C, options.D];
    if (!Array.isArray(options) || options.length !== 4 || options.some(x => x === null || x === undefined || String(x).trim() === "")) throw new Error("exactly four non-empty options are required");
    options = options.map(x => String(x).trim());
    const answer = String(raw.answer ?? raw.correct_answer ?? "").trim().toUpperCase();
    if (!/^[A-D]$/.test(answer)) throw new Error("answer must be one letter: A, B, C, or D");
    let cognitive = String(raw.cognitive_type || raw.cognitive || "").trim();
    const cogN = norm(cognitive);
    if (!cognitive) cognitive = /\b(calculate|compute|find|determine|numerical|value of|how much)\b/i.test(question) ? "Applied/Numerical" : "Conceptual";
    else if (["recall","memory"].includes(cogN)) cognitive = "Recall";
    else if (["conceptual","concept"].includes(cogN)) cognitive = "Conceptual";
    else if (["applied numerical","applied","numerical","application"].includes(cogN)) cognitive = "Applied/Numerical";
    else throw new Error(`cognitive_type “${cognitive}” must be Recall, Conceptual, or Applied/Numerical`);
    const marks = Number(raw.marks ?? 1), penalty = Number(raw.negative_marks ?? el("mockDefaultPenalty")?.value ?? 0.333);
    if (!Number.isFinite(marks) || marks <= 0) throw new Error("marks must be a positive number");
    if (!Number.isFinite(penalty) || penalty < 0) throw new Error("negative_marks must be zero or a positive number");
    return {
      code:classification.code, number:"", subject:String(raw.subject || doc.subject || "RRB JE Mechanical"),
      upload_category:String(raw.upload_category || MODULES.find(m => `52${m.id}` === selectedCategory)?.name || GENERAL.find(g => g.code === selectedCategory)?.name || (selectedCategory === "529900" ? EXCLUDED.topic : "") || moduleFromText(`${doc.title || ""} ${doc.subject || ""} ${raw.topic || ""} ${question}`)?.name || classification.topic),
      topic:classification.topic, subtopic:classification.subtopic, cognitive_type:cognitive,
      section:String(raw.section || classification.section),
      folder_path:String(raw.folder_path || `RRB JE Mechanical/${classification.topic}/${classification.subtopic}`),
      marks, negative_marks:penalty, question, options, answer,
      explanation:String(raw.explanation || "").trim(),
      source_topic:String(raw.source_topic || raw.topic || raw.subtopic || "").trim(),
      source_exam:String(raw.source_exam || raw.exam || "").trim()
    };
  }

  let app = null;
  let bankPage = 0;
  let staged = [];
  let attemptTimer = null;
  let runnerState = null;
  let lastAttemptView = null;
  const selected = new Set();
  const el = id => document.getElementById(id);
  const bank = () => Array.isArray(app?.getState()?.mockQuestionBank) ? app.getState().mockQuestionBank : [];
  const getState = () => app.getState();
  const persist = () => { app.saveState(); };

  function ensureState() {
    const s = getState();
    if (!Array.isArray(s.mockQuestionBank)) s.mockQuestionBank = [];
    if (!Array.isArray(s.mockAttempts)) s.mockAttempts = [];
    if (!s.mockQuestionCounters || typeof s.mockQuestionCounters !== "object") s.mockQuestionCounters = {};
    if (!Array.isArray(s.mockSelectedIds)) s.mockSelectedIds = [];
    const validIds = new Set(s.mockQuestionBank.map(q => q.number));
    selected.forEach(id => { if (!validIds.has(id)) selected.delete(id); });
    s.mockSelectedIds.forEach(id => selected.add(id));
  }
  function persistSelection() {
    getState().mockSelectedIds = [...selected];
    persist();
  }
  function selectedQuestions() { return bank().filter(q => selected.has(q.number)); }
  function filteredQuestions() {
    const query = norm(el("mockBankSearch")?.value || "");
    const module = el("mockBankModule")?.value || "all";
    const cognitive = el("mockBankCognitive")?.value || "all";
    return bank().filter(q => {
      const codePrefix = module !== "all" ? module : "";
      if (codePrefix) {
        const categoryModule = MODULES.find(m => `52${m.id}` === codePrefix);
        if (categoryModule && q.upload_category) {
          if (norm(q.upload_category) !== norm(categoryModule.name)) return false;
        } else if (!String(q.code).startsWith(codePrefix)) return false;
      }
      if (cognitive !== "all" && q.cognitive_type !== cognitive) return false;
      if (!query) return true;
      return norm([q.number,q.code,q.topic,q.subtopic,q.source_topic,q.source_exam,q.question,q.explanation,...(q.options || [])].join(" ")).includes(query);
    });
  }
  function currentNumbers(code, pending = []) {
    let max = Number(getState().mockQuestionCounters?.[code] || 0);
    [...bank(), ...pending].forEach(q => {
      if (String(q.code) !== String(code)) return;
      const match = String(q.number || "").match(/-(\d+)$/);
      if (match) max = Math.max(max, Number(match[1]));
    });
    return max;
  }
  function assignNumbers(questions, pending = []) {
    const nextByCode = new Map();
    const existing = new Set(bank().map(q => `${q.code}|${norm(q.question)}|${norm(q.source_exam)}`));
    const output = [];
    const skipped = [];
    for (const item of questions) {
      const fingerprint = `${item.code}|${norm(item.question)}|${norm(item.source_exam)}`;
      if (existing.has(fingerprint)) { skipped.push(item); continue; }
      const n = (nextByCode.get(item.code) ?? currentNumbers(item.code, pending)) + 1;
      if (n > 99) throw new Error(`code ${item.code} already has 99 questions; the blueprint number format allows two digits per code`);
      nextByCode.set(item.code, n);
      output.push({ ...item, number:`${item.code}-${String(n).padStart(2,"0")}` });
    }
    return { output, skipped, nextByCode };
  }
  function setTab(tab) {
    const bankActive = tab === "bank";
    el("mockBankPanel").classList.toggle("hidden", !bankActive);
    el("mockYamlPanel").classList.toggle("hidden", bankActive);
    el("mockBankTab").setAttribute("aria-pressed", String(bankActive));
    el("mockYamlTab").setAttribute("aria-pressed", String(!bankActive));
  }
  function populateModuleFilter() {
    const select = el("mockBankModule");
    if (!select) return;
    const old = select.value || "all";
    const choices = [
      ["52", "All Mechanical modules"],
      ...MODULES.map(m => [`52${m.id}`, m.name]),
      ["100100", "General Awareness"], ["140100", "Physics & Chemistry"],
      ["410100", "Computers"], ["320100", "Environment"], ["529900", "Excluded domains"]
    ];
    select.innerHTML = '<option value="all">All modules</option>' + choices.map(([value,label]) => `<option value="${value}">${escapeHtml(label)}</option>`).join("");
    if ([...select.options].some(o => o.value === old)) select.value = old;
  }
  function populateUploadCategories() {
    const select = el("mockYamlCategory");
    if (!select) return;
    const old = select.value || "auto";
    const options = [
      ...MODULES.map(m => [`52${m.id}`, m.name]),
      ...GENERAL.map(g => [g.code, g.name]), ["529900", "Out of Syllabus (Excluded)"]
    ];
    select.innerHTML = '<option value="auto">Auto-detect category from file and questions</option>' + options.map(([value,label]) => `<option value="${value}">${escapeHtml(label)}</option>`).join("");
    if ([...select.options].some(o => o.value === old)) select.value = old;
  }
  function renderCategoryBlocks() {
    const host = el("mockCategoryBlocks");
    if (!host) return;
    const current = el("mockBankModule").value;
    const countFor = prefix => bank().filter(q => {
      if (prefix === "all") return true;
      if (prefix === "52") return String(q.code).startsWith("52");
      const categoryModule = MODULES.find(m => `52${m.id}` === prefix);
      if (categoryModule && q.upload_category) return norm(q.upload_category) === norm(categoryModule.name);
      return prefix.length === 4 ? String(q.code).startsWith(prefix) : String(q.code) === prefix;
    }).length;
    const blocks = [["all", "All", bank().length], ...MODULES.map(m => [`52${m.id}`, m.name.replace(" & Hydraulic Machinery", "").replace(" & Finishing Processes", ""), countFor(`52${m.id}`)]), ...GENERAL.map(g => [g.code, g.name.replace("Basics of ", ""), countFor(g.code)]), ["529900", "Excluded", countFor("529900")]];
    host.innerHTML = blocks.map(([value,label,count]) => `<button type="button" data-mock-category-filter="${value}" class="rounded-lg border px-2 py-1.5 text-[9px] font-bold ${current === value ? "border-violet-400 bg-violet-100 text-violet-900" : "border-slate-200 bg-white text-slate-600"}">${escapeHtml(label)} <span class="ml-0.5 opacity-70">${count}</span></button>`).join("");
  }
  function renderCodeRegistry() {
    const host = el("mockCodeRegistry");
    if (!host) return;
    const groups = MODULES.map(m => `<div class="rounded-lg border border-slate-200 p-2.5"><div class="text-[11px] font-extrabold text-slate-800">52${m.id}xx · ${escapeHtml(m.name)}</div><div class="flex flex-wrap gap-1 mt-1">${m.topics.map(([u,n]) => `<span class="rounded-md bg-slate-100 px-1.5 py-1 text-[9px] text-slate-600">52${m.id}${u} ${escapeHtml(n)}</span>`).join("")}<span class="rounded-md bg-slate-100 px-1.5 py-1 text-[9px] text-slate-600">52${m.id}00 General</span></div></div>`).join("");
    const general = GENERAL.map(g => `<span class="rounded-md bg-slate-100 px-1.5 py-1 text-[9px] text-slate-600">${g.code} ${escapeHtml(g.name)}</span>`).join("");
    host.innerHTML = `<div class="text-[10px] text-slate-500">Mechanical codes use <strong>52 + module + micro-topic</strong>; question numbers count upward per code. Module-only items use suffix 00.</div><div class="grid sm:grid-cols-2 gap-2">${groups}</div><div class="rounded-lg border border-slate-200 p-2.5"><div class="text-[10px] font-bold text-slate-700 mb-1">General abilities & excluded</div><div class="flex flex-wrap gap-1">${general}<span class="rounded-md bg-rose-50 px-1.5 py-1 text-[9px] text-rose-700">529900 Excluded domain</span></div></div>`;
  }
  function renderBank() {
    const all = bank(), rows = filteredQuestions();
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    bankPage = Math.min(bankPage, pages - 1);
    const pageRows = rows.slice(bankPage * PAGE_SIZE, (bankPage + 1) * PAGE_SIZE);
    el("mockBankCountHero").textContent = all.length;
    el("mockBankCount").textContent = all.length ? `${rows.length} shown · ${all.length} saved · ${selected.size} selected` : "No questions saved yet. Use Add from YAML to start your bank.";
    el("mockBuildTest").textContent = `Build timed mock (${selected.size})`;
    el("mockBuildTest").disabled = selected.size === 0;
    el("mockExportYaml").disabled = all.length === 0;
    renderCategoryBlocks();
    const host = el("mockBankList");
    host.innerHTML = pageRows.length ? pageRows.map(q => `
      <article class="rounded-xl border border-slate-200 bg-white p-3">
        <div class="flex items-start gap-2.5">
          <input type="checkbox" data-mock-select="${escapeHtml(q.number)}" ${selected.has(q.number) ? "checked" : ""} aria-label="Select ${escapeHtml(q.number)}" class="mt-1 h-4 w-4 rounded border-slate-300 accent-violet-600" />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5"><span class="rounded-md bg-violet-50 px-2 py-1 text-[10px] font-extrabold text-violet-800">${escapeHtml(q.number)}</span><span class="rounded-md bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-800">${escapeHtml(q.topic)} · ${escapeHtml(q.subtopic)}</span><span class="rounded-md bg-teal-50 px-1.5 py-1 text-[9px] font-bold text-teal-800">Saved: ${escapeHtml(q.upload_category || q.topic)}</span><span class="text-[9px] text-slate-500">${escapeHtml(q.cognitive_type)}</span></div>
            <p class="mt-2 text-xs font-semibold leading-relaxed text-slate-800 whitespace-pre-wrap">${escapeHtml(q.question)}</p>
            <div class="mt-1 text-[9px] text-slate-500">${q.source_topic ? `Source topic: ${escapeHtml(q.source_topic)} · ` : ""}${q.source_exam ? escapeHtml(q.source_exam) : ""}</div>
            <details class="mt-2"><summary class="cursor-pointer text-[10px] font-bold text-slate-500">Options & answer</summary><ol class="mt-1 space-y-1 text-[10px] text-slate-600">${q.options.map((o,i) => `<li><strong>${"ABCD"[i]}.</strong> ${escapeHtml(o)}</li>`).join("")}</ol><p class="mt-1 text-[10px] text-emerald-700 font-bold">Key: ${escapeHtml(q.answer)}${q.explanation ? ` · ${escapeHtml(q.explanation)}` : ""}</p><p class="text-[9px] text-slate-400">${escapeHtml(q.code)} · +${q.marks} / −${q.negative_marks}</p></details>
          </div>
          <button type="button" data-mock-delete="${escapeHtml(q.number)}" class="shrink-0 rounded-lg bg-rose-50 px-2 py-1.5 text-[9px] font-bold text-rose-700" aria-label="Delete question ${escapeHtml(q.number)}">Delete</button>
        </div>
      </article>`).join("") : `<div class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">${all.length ? "No saved questions match these filters." : "Your question bank is empty. Import a YAML question set to begin."}</div>`;
    el("mockBankPager").innerHTML = rows.length > PAGE_SIZE ? `<button type="button" data-mock-page="prev" ${bankPage === 0 ? "disabled" : ""} class="px-3 py-2 rounded-lg bg-slate-100 text-[10px] font-bold disabled:opacity-40">← Previous</button><span class="text-[10px] text-slate-500">Page ${bankPage + 1} of ${pages}</span><button type="button" data-mock-page="next" ${bankPage >= pages - 1 ? "disabled" : ""} class="px-3 py-2 rounded-lg bg-slate-100 text-[10px] font-bold disabled:opacity-40">Next →</button>` : "";
    renderHistory();
  }
  function renderHistory() {
    const host = el("mockAttemptHistory"), attempts = getState().mockAttempts || [];
    host.innerHTML = `<div class="text-[10px] font-extrabold text-slate-700 mb-2">Recent timed mocks</div>${attempts.length ? `<div class="space-y-1.5">${attempts.slice(0,5).map(a => `<div class="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px]"><span class="truncate font-semibold text-slate-700">${escapeHtml(a.title || "Practice mock")} · ${a.total} Q</span><span class="shrink-0 font-extrabold text-violet-700">${Number(a.score).toFixed(2)} / ${Number(a.maxScore).toFixed(2)}</span></div>`).join("")}</div>` : '<div class="text-[10px] text-slate-400">Completed test summaries will appear here.</div>'}`;
  }

  function setYamlStatus(message, type = "info") {
    const box = el("mockYamlStatus");
    box.className = `rounded-xl p-3 text-xs ${type === "error" ? "bg-rose-50 text-rose-800 border border-rose-200" : type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-blue-50 text-blue-800 border border-blue-200"}`;
    box.textContent = message;
    box.classList.remove("hidden");
  }
  function yamlQuote(value) { return JSON.stringify(String(value ?? "")); }
  function toYaml(questions, title = "RRB JE Mechanical — Question Bank", duration = 30) {
    const rows = [`title: ${yamlQuote(title)}`, `duration_minutes: ${duration}`, `subject: "RRB JE Mechanical"`, "questions:"];
    questions.forEach(q => {
      rows.push(`  - code: ${q.code}`, `    number: ${yamlQuote(q.number)}`, `    subject: ${yamlQuote(q.subject)}`, `    upload_category: ${yamlQuote(q.upload_category || q.topic)}`, `    topic: ${yamlQuote(q.topic)}`, `    subtopic: ${yamlQuote(q.subtopic)}`, ...(q.source_topic ? [`    source_topic: ${yamlQuote(q.source_topic)}`] : []), ...(q.source_exam ? [`    source_exam: ${yamlQuote(q.source_exam)}`] : []), `    cognitive_type: ${yamlQuote(q.cognitive_type)}`, `    section: ${yamlQuote(q.section)}`, `    folder_path: ${yamlQuote(q.folder_path)}`, `    marks: ${q.marks}`, `    negative_marks: ${q.negative_marks}`, `    question: ${yamlQuote(q.question)}`, "    options:");
      q.options.forEach(option => rows.push(`      - ${yamlQuote(option)}`));
      rows.push(`    answer: ${q.answer}`, `    explanation: ${yamlQuote(q.explanation || "")}`);
    });
    return rows.join("\n");
  }
  function downloadText(filename, text, mime) {
    if (window.AndroidDownloads?.saveTextFile) {
      window.AndroidDownloads.saveTextFile(filename, mime, text);
      return;
    }
    const url = URL.createObjectURL(new Blob([text], {type:mime}));
    const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function sampleQuestionDocument() {
    return {
      title:"RRB JE Mechanical — Sample Practice Set",
      duration_minutes:30,
      subject:"RRB JE Mechanical",
      questions:[{
        topic:"Thermal Engineering",
        subtopic:"Air Standard Cycles",
        cognitive_type:"Applied",
        question:"For an ideal Otto cycle, temperatures at the start and end of compression are 300 K and 600 K. What is the air-standard efficiency?",
        options:["87%","78%","60%","50%"],
        answer:"D",
        explanation:"For an ideal Otto cycle, efficiency = 1 − T1/T2.\n= 1 − 300/600 = 0.50 = 50%.",
        source_exam:"Sample only — replace with the paper/source",
        marks:1,
        negative_marks:0.333
      }]
    };
  }
  function sampleYamlText() {
    return `title: RRB JE Mechanical — Sample Practice Set\nduration_minutes: 30\nsubject: RRB JE Mechanical\nquestions:\n  - topic: Thermal Engineering\n    subtopic: Air Standard Cycles\n    cognitive_type: Applied\n    question: >-\n      For an ideal Otto cycle, temperatures at the start and end of compression are 300 K and 600 K.\n      What is the air-standard efficiency?\n    options:\n      - "87%"\n      - "78%"\n      - "60%"\n      - "50%"\n    answer: D\n    explanation: >-\n      For an ideal Otto cycle, efficiency = 1 − T1/T2.\n      = 1 − 300/600 = 0.50 = 50%.\n    source_exam: "Sample only — replace with the paper/source"\n    marks: 1\n    negative_marks: 0.333\n`;
  }
  function downloadJsonSample() {
    const text = JSON.stringify(sampleQuestionDocument(), null, 2) + "\n";
    downloadText("rrb-je-mcq-sample.json", text, "application/json;charset=utf-8");
    app.showToast("JSON sample ready to save");
  }
  function downloadYamlSample() {
    downloadText("rrb-je-mcq-sample.yaml", sampleYamlText(), "text/yaml;charset=utf-8");
    app.showToast("YAML sample ready to save");
  }

  function validateYaml() {
    staged = [];
    el("mockYamlPreview").innerHTML = "";
    el("mockYamlPreview").classList.add("hidden");
    el("mockAddYamlToBank").disabled = true;
    try {
      const { doc, questions } = parseInput(el("mockYamlInput").value);
      if (!questions.length) throw new Error("The questions list is empty.");
      const category = el("mockYamlCategory").value || "auto";
      const valid = [], problems = [];
      questions.forEach((q, index) => {
        try { valid.push(normalizeQuestion(q, doc, category)); }
        catch (error) { problems.push(`Question ${index + 1}: ${error.message}`); }
      });
      const assigned = assignNumbers(valid);
      staged = assigned.output;
      const preview = el("mockYamlPreview");
      if (staged.length) {
        preview.innerHTML = staged.map(q => `<article class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="flex flex-wrap items-center gap-1.5"><span class="rounded-md bg-violet-100 px-2 py-1 text-[10px] font-extrabold text-violet-900">${escapeHtml(q.number)}</span><span class="text-[10px] font-bold text-slate-600">${escapeHtml(q.topic)} › ${escapeHtml(q.subtopic)}</span>${q.source_topic ? `<span class="text-[9px] text-slate-500">from ${escapeHtml(q.source_topic)}</span>` : ""}</div><p class="mt-2 text-xs font-semibold leading-relaxed text-slate-800">${escapeHtml(q.question)}</p><div class="mt-1 text-[10px] text-slate-500">${escapeHtml(q.cognitive_type)} · ${q.marks} mark · −${q.negative_marks} penalty · key ${q.answer}${q.source_exam ? ` · ${escapeHtml(q.source_exam)}` : ""}</div></article>`).join("");
        preview.classList.remove("hidden");
      }
      const notes = [];
      if (staged.length) notes.push(`${staged.length} of ${questions.length} question${questions.length === 1 ? "" : "s"} ready. Every preview row has a generated ID and will be saved in the local bank.`);
      const excludedCount = staged.filter(q => q.code === "529900").length;
      if (excludedCount) notes.push(`${excludedCount} out-of-syllabus question${excludedCount === 1 ? "" : "s"} will be stored under code 529900.`);
      if (assigned.skipped.length) notes.push(`${assigned.skipped.length} duplicate${assigned.skipped.length === 1 ? "" : "s"} already in the bank will be skipped.`);
      if (problems.length) notes.push(`${problems.length} issue${problems.length === 1 ? "" : "s"}: ${problems.slice(0,4).join("; ")}${problems.length > 4 ? `; and ${problems.length - 4} more` : ""}`);
      if (!staged.length && !problems.length) notes.push("All questions are already in the bank.");
      setYamlStatus(notes.join(" "), problems.length ? "error" : staged.length ? "success" : "info");
      el("mockAddYamlToBank").disabled = staged.length === 0;
      el("mockAddYamlToBank").dataset.title = doc.title || "Practice questions";
    } catch (error) {
      setYamlStatus(error.message || "Could not parse this YAML.", "error");
    }
  }
  function addStagedToBank() {
    if (!staged.length) return;
    const assigned = assignNumbers(staged);
    if (!assigned.output.length) { setYamlStatus("These questions are already saved in the bank.", "info"); el("mockAddYamlToBank").disabled = true; return; }
    const s = getState();
    s.mockQuestionBank.push(...assigned.output);
    assigned.nextByCode.forEach((number, code) => { s.mockQuestionCounters[code] = number; });
    assigned.output.forEach(q => selected.add(q.number));
    persistSelection();
    persist();
    const count = assigned.output.length;
    staged = [];
    el("mockYamlInput").value = "";
    el("mockYamlPreview").innerHTML = "";
    el("mockYamlPreview").classList.add("hidden");
    el("mockAddYamlToBank").disabled = true;
    setYamlStatus(`Added ${count} question${count === 1 ? "" : "s"} to the bank. IDs are saved in this app and in exported backups.`, "success");
    setTab("bank");
    el("mockBankModule").value = "all";
    bankPage = 0;
    renderBank();
    app.showToast(`${count} question${count === 1 ? "" : "s"} added to bank`);
  }
  function templateYaml() {
    el("mockYamlInput").value = `title: RRB JE Mechanical — Practice Set\nduration_minutes: 30\nsubject: RRB JE Mechanical\nquestions:\n  - topic: Thermal Engineering\n    subtopic: IC Engines\n    cognitive_type: Conceptual\n    question: >-\n      In a four-stroke diesel engine, when does the inlet valve normally open?\n    options:\n      - 10 to 25 degrees before TDC\n      - 25 to 40 degrees before BDC\n      - Exactly at TDC\n      - 30 to 45 degrees after TDC\n    answer: A\n    explanation: >-\n      Add a verified explanation here. Check imported answer keys before use.\n    marks: 1\n    negative_marks: 0.333\n`;
    el("mockYamlFilename").textContent = "Template loaded";
    el("mockYamlStatus").classList.add("hidden");
    el("mockYamlPreview").classList.add("hidden");
    staged = [];
    el("mockAddYamlToBank").disabled = true;
  }

  function saveAttemptState() {
    const s = getState();
    s.mockActiveTest = runnerState ? {
      questionNumbers:runnerState.questions.map(q => q.number), title:runnerState.title,
      durationSeconds:runnerState.durationSeconds, endsAt:runnerState.endsAt,
      answers:runnerState.answers, flagged:[...runnerState.flagged], current:runnerState.current
    } : null;
    persist();
  }
  function showMockView(view) {
    const running = view === "runner", results = view === "results";
    if (!running && !results) setTab("bank");
    el("mockStudioLanding").classList.toggle("hidden", running || results);
    el("mockRunner").classList.toggle("hidden", !running);
    el("mockResults").classList.toggle("hidden", !results);
    el("mockPlanExtras").classList.toggle("hidden", running || results);
  }
  function buildTest() {
    const questions = selectedQuestions();
    if (!questions.length) return;
    const durationMinutes = Math.max(1, Math.min(600, Number(el("mockTestDuration").value) || 30));
    const ordered = questions.slice();
    for (let i = ordered.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordered[i], ordered[j]] = [ordered[j], ordered[i]]; }
    runnerState = { questions:ordered, title:`Practice Mock · ${ordered.length} questions`, durationSeconds:durationMinutes * 60, endsAt:Date.now() + durationMinutes * 60000, answers:{}, flagged:new Set(), current:0 };
    saveAttemptState();
    showMockView("runner");
    renderRunner();
    clearInterval(attemptTimer);
    attemptTimer = setInterval(tickTimer, 1000);
    tickTimer();
  }
  function resumeTest(saved) {
    const lookup = new Map(bank().map(q => [q.number,q]));
    const questions = (saved.questionNumbers || []).map(id => lookup.get(id)).filter(Boolean);
    if (!questions.length) { getState().mockActiveTest = null; persist(); return false; }
    runnerState = { questions, title:saved.title || `Practice Mock · ${questions.length} questions`, durationSeconds:saved.durationSeconds || 1800, endsAt:saved.endsAt || Date.now(), answers:saved.answers || {}, flagged:new Set(saved.flagged || []), current:Math.min(saved.current || 0, questions.length - 1) };
    showMockView("runner");
    renderRunner();
    clearInterval(attemptTimer);
    attemptTimer = setInterval(tickTimer, 1000);
    tickTimer();
    return true;
  }
  function tickTimer() {
    if (!runnerState) return;
    const seconds = Math.max(0, Math.ceil((runnerState.endsAt - Date.now()) / 1000));
    el("mockRunnerTimer").textContent = `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
    el("mockRunnerTimer").classList.toggle("text-rose-700", seconds <= 60);
    if (seconds <= 0) finishTest(true);
  }
  function renderRunner() {
    if (!runnerState) return;
    const { questions, current, answers, flagged } = runnerState;
    const q = questions[current];
    el("mockRunnerTitle").textContent = runnerState.title;
    el("mockRunnerProgress").textContent = `Question ${current + 1} of ${questions.length}`;
    el("mockRunnerProgressBar").style.width = `${((current + 1) / questions.length) * 100}%`;
    el("mockRunnerId").textContent = q.number;
    el("mockRunnerTopic").textContent = `${q.topic} · ${q.subtopic}`;
    el("mockRunnerMarks").textContent = `+${q.marks} / −${q.negative_marks ?? (Number(el("mockDefaultPenalty").value) || 0.333)}`;
    el("mockRunnerQuestion").textContent = q.question;
    el("mockRunnerOptions").innerHTML = q.options.map((option, index) => {
      const letter = "ABCD"[index], chosen = answers[q.number] === letter;
      return `<button type="button" data-mock-answer="${letter}" class="mock-answer-option w-full rounded-xl border p-3 text-left text-xs leading-relaxed ${chosen ? "border-violet-500 bg-violet-50 text-violet-950 ring-1 ring-violet-400" : "border-slate-200 bg-white text-slate-700"}"><span class="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg ${chosen ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"} font-extrabold">${letter}</span>${escapeHtml(option)}</button>`;
    }).join("");
    el("mockRunnerMark").textContent = flagged.has(q.number) ? "★ Marked for review" : "☆ Mark for review";
    el("mockRunnerPrev").disabled = current === 0;
    el("mockRunnerPrev").classList.toggle("opacity-40", current === 0);
    el("mockRunnerNext").textContent = current === questions.length - 1 ? "Last question →" : "Save & Next →";
    const answered = Object.keys(answers).length;
    el("mockRunnerCounts").textContent = `${answered} answered · ${flagged.size} marked`;
    el("mockRunnerPalette").innerHTML = questions.map((item, index) => {
      const isAnswered = Boolean(answers[item.number]), isFlagged = flagged.has(item.number);
      const styles = index === current ? "bg-violet-600 text-white" : isFlagged ? "bg-amber-100 text-amber-900" : isAnswered ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-600";
      return `<button type="button" data-mock-jump="${index}" class="h-8 min-w-8 rounded-lg px-2 text-[10px] font-extrabold ${styles}">${index + 1}</button>`;
    }).join("");
  }

  function finishTest(auto = false) {
    if (!runnerState) return;
    clearInterval(attemptTimer); attemptTimer = null;
    const answers = runnerState.answers, rows = runnerState.questions;
    let correct = 0, wrong = 0, blank = 0, score = 0, maxScore = 0;
    rows.forEach(q => {
      const marks = Number(q.marks || 1), penalty = Number(q.negative_marks ?? el("mockDefaultPenalty").value ?? 0.333);
      maxScore += marks;
      if (!answers[q.number]) blank++;
      else if (answers[q.number] === q.answer) { correct++; score += marks; }
      else { wrong++; score -= penalty; }
    });
    score = Math.round(score * 1000) / 1000;
    const title = runnerState.title;
    const attempt = { title, total:rows.length, correct, wrong, blank, score, maxScore:Math.round(maxScore * 1000) / 1000, date:new Date().toISOString(), answers:{...answers}, questionNumbers:rows.map(q => q.number) };
    const s = getState();
    s.mockAttempts.unshift(attempt); s.mockAttempts = s.mockAttempts.slice(0,30); s.mockActiveTest = null;
    lastAttemptView = { attempt, questions:rows, auto };
    persist(); runnerState = null;
    renderResults(attempt, rows, auto);
    showMockView("results");
    renderBank();
  }
  function renderResults(attempt, questions, auto) {
    el("mockResultTitle").textContent = `${attempt.score.toFixed(2)} / ${attempt.maxScore.toFixed(2)}`;
    el("mockResultSummary").textContent = `${attempt.correct} correct · ${attempt.wrong} incorrect · ${attempt.blank} unanswered${auto ? " · submitted when time ended" : ""}`;
    const percent = attempt.maxScore ? Math.max(0, Math.round(attempt.score / attempt.maxScore * 100)) : 0;
    el("mockResultStats").innerHTML = [["Accuracy",`${percent}%`],["Correct",attempt.correct],["Incorrect",attempt.wrong],["Unanswered",attempt.blank],["Questions",attempt.total]].map(([label,value]) => `<div class="rounded-xl bg-slate-50 p-3 text-center"><div class="text-base font-extrabold text-slate-900">${escapeHtml(value)}</div><div class="text-[9px] font-bold uppercase tracking-wide text-slate-500">${escapeHtml(label)}</div></div>`).join("");
    el("mockResultReview").innerHTML = questions.map((q,i) => {
      const selected = attempt.answers[q.number], isCorrect = selected === q.answer;
      const color = !selected ? "border-slate-200" : isCorrect ? "border-emerald-300" : "border-rose-300";
      return `<article class="rounded-xl border ${color} bg-white p-3"><div class="flex flex-wrap items-center justify-between gap-1"><span class="text-[9px] font-extrabold text-violet-700">${escapeHtml(q.number)} · Q${i+1}</span><span class="text-[9px] font-bold ${!selected ? "text-slate-500" : isCorrect ? "text-emerald-700" : "text-rose-700"}">${!selected ? "Unanswered" : isCorrect ? `Correct +${q.marks}` : `Incorrect −${q.negative_marks ?? el("mockDefaultPenalty").value}`}</span></div><p class="mt-1.5 text-xs font-semibold text-slate-800 whitespace-pre-wrap">${escapeHtml(q.question)}</p><div class="mt-1 space-y-0.5 text-[10px]">${q.options.map((o,j) => { const letter="ABCD"[j]; const mark = letter === q.answer ? "✓" : letter === selected ? "×" : ""; const tone = letter === q.answer ? "font-bold text-emerald-700" : letter === selected ? "text-rose-700" : "text-slate-500"; return `<div class="${tone}">${letter}. ${escapeHtml(o)} ${mark}</div>`; }).join("")}</div>${q.explanation ? `<p class="mt-2 rounded-lg bg-blue-50 p-2 text-[10px] leading-relaxed text-blue-900"><strong>Explanation:</strong> ${escapeHtml(q.explanation)}</p>` : ""}</article>`;
    }).join("");
  }

  function handleBankClick(event) {
    const pageButton = event.target.closest("[data-mock-page]");
    if (pageButton) { bankPage += pageButton.dataset.mockPage === "next" ? 1 : -1; renderBank(); return; }
    const del = event.target.closest("[data-mock-delete]");
    if (del) {
      const id = del.dataset.mockDelete;
      getState().mockQuestionBank = bank().filter(q => q.number !== id);
      selected.delete(id); persistSelection(); persist(); renderBank(); app.showToast("Question removed"); return;
    }
  }
  function bindEvents() {
    el("mockBankTab").addEventListener("click", () => setTab("bank"));
    el("mockYamlTab").addEventListener("click", () => setTab("yaml"));
    ["mockBankSearch"].forEach(id => el(id).addEventListener("input", () => { bankPage=0; renderBank(); }));
    ["mockBankModule","mockBankCognitive"].forEach(id => el(id).addEventListener("change", () => { bankPage=0; renderBank(); }));
    el("mockBankList").addEventListener("change", event => {
      const input = event.target.closest("[data-mock-select]"); if (!input) return;
      input.checked ? selected.add(input.dataset.mockSelect) : selected.delete(input.dataset.mockSelect);
      persistSelection(); renderBank();
    });
    el("mockBankList").addEventListener("click", handleBankClick);
    el("mockBankPager").addEventListener("click", handleBankClick);
    el("mockCategoryBlocks").addEventListener("click", event => {
      const button = event.target.closest("[data-mock-category-filter]");
      if (!button) return;
      el("mockBankModule").value = button.dataset.mockCategoryFilter;
      bankPage = 0;
      renderBank();
    });
    el("mockYamlCategory").addEventListener("change", () => {
      const value = el("mockYamlCategory").value;
      const module = MODULES.find(m => `52${m.id}` === value);
      const general = GENERAL.find(g => g.code === value);
      el("mockYamlCategoryHint").textContent = module ? `All questions in this file will be saved in ${module.name}; recognized micro-topics get their own code, and the rest use ${`52${module.id}00`} General / Mixed.` : general ? `All questions in this file will be saved in ${general.name} (${general.code}).` : value === "auto" ? "The app will use the file title and question topics to infer a module. You can choose one here if the YAML uses subsection labels." : "All questions will be tagged as out-of-syllabus.";
      el("mockYamlPreview").classList.add("hidden");
      el("mockYamlStatus").classList.add("hidden");
      el("mockAddYamlToBank").disabled = true;
      staged = [];
    });
    el("mockSelectVisible").addEventListener("click", () => { filteredQuestions().slice(bankPage * PAGE_SIZE, (bankPage + 1) * PAGE_SIZE).forEach(q => selected.add(q.number)); persistSelection(); renderBank(); });
    el("mockClearSelection").addEventListener("click", () => { selected.clear(); persistSelection(); renderBank(); });
    el("mockExportYaml").addEventListener("click", () => {
      const rows = selected.size ? selectedQuestions() : bank();
      if (!rows.length) return;
      downloadText("rrb-je-question-bank.yaml", toYaml(rows), "text/yaml;charset=utf-8");
      app.showToast(`Exported ${rows.length} question${rows.length === 1 ? "" : "s"}`);
    });
    el("mockLoadTemplate").addEventListener("click", templateYaml);
    el("mockDownloadJsonSample").addEventListener("click", downloadJsonSample);
    el("mockDownloadYamlSample").addEventListener("click", downloadYamlSample);
    el("mockClearYaml").addEventListener("click", () => { el("mockYamlInput").value=""; el("mockYamlStatus").classList.add("hidden"); el("mockYamlPreview").classList.add("hidden"); el("mockAddYamlToBank").disabled=true; staged=[]; el("mockYamlFilename").textContent="Paste or select a file"; });
    el("mockPreviewYaml").addEventListener("click", validateYaml);
    el("mockAddYamlToBank").addEventListener("click", addStagedToBank);
    el("mockYamlFile").addEventListener("change", event => {
      const file = event.target.files?.[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        el("mockYamlInput").value=String(reader.result || "");
        el("mockYamlFilename").textContent=file.name;
        if (el("mockYamlCategory").value === "auto") {
          try {
            const {doc} = parseInput(String(reader.result || ""));
            const inferred = moduleFromText(`${file.name} ${doc.title || ""} ${doc.subject || ""}`);
            if (inferred) el("mockYamlCategory").value = `52${inferred.id}`;
            el("mockYamlCategory").dispatchEvent(new Event("change"));
          } catch (_) {}
        }
        el("mockYamlStatus").classList.add("hidden"); el("mockYamlPreview").classList.add("hidden"); el("mockAddYamlToBank").disabled=true; staged=[];
      };
      reader.onerror = () => setYamlStatus("Could not read that file.", "error");
      reader.readAsText(file);
      event.target.value="";
    });
    el("mockBuildTest").addEventListener("click", buildTest);
    el("mockRunnerOptions").addEventListener("click", event => {
      const button = event.target.closest("[data-mock-answer]"); if (!button || !runnerState) return;
      const q = runnerState.questions[runnerState.current];
      runnerState.answers[q.number] = button.dataset.mockAnswer; saveAttemptState(); renderRunner();
    });
    el("mockRunnerMark").addEventListener("click", () => { if (!runnerState) return; const id=runnerState.questions[runnerState.current].number; runnerState.flagged.has(id) ? runnerState.flagged.delete(id) : runnerState.flagged.add(id); saveAttemptState(); renderRunner(); });
    el("mockRunnerClear").addEventListener("click", () => { if (!runnerState) return; delete runnerState.answers[runnerState.questions[runnerState.current].number]; saveAttemptState(); renderRunner(); });
    el("mockRunnerPrev").addEventListener("click", () => { if (!runnerState) return; runnerState.current=Math.max(0,runnerState.current-1); saveAttemptState(); renderRunner(); });
    el("mockRunnerNext").addEventListener("click", () => { if (!runnerState) return; runnerState.current=Math.min(runnerState.questions.length-1,runnerState.current+1); saveAttemptState(); renderRunner(); });
    el("mockRunnerPalette").addEventListener("click", event => { const button=event.target.closest("[data-mock-jump]"); if (!button || !runnerState) return; runnerState.current=Number(button.dataset.mockJump); saveAttemptState(); renderRunner(); });
    el("mockRunnerSubmit").addEventListener("click", () => { if (runnerState && confirm("Submit this mock and see your score?")) finishTest(false); });
    el("mockRunnerExit").addEventListener("click", () => { if (!runnerState || !confirm("Exit this mock? Your answers will be discarded.")) return; runnerState=null; clearInterval(attemptTimer); attemptTimer=null; getState().mockActiveTest=null; persist(); showMockView("bank"); renderBank(); });
    el("mockResultsBack").addEventListener("click", () => { lastAttemptView=null; showMockView("bank"); renderBank(); });
  }

  function init(options) {
    app = options;
    ensureState();
    populateModuleFilter();
    populateUploadCategories();
    renderCodeRegistry();
    bindEvents();
    el("mockYamlCategory").dispatchEvent(new Event("change"));
    renderBank();
    if (getState().mockActiveTest) resumeTest(getState().mockActiveTest);
    else showMockView("bank");
  }
  function refresh() {
    if (!app) return;
    ensureState();
    populateModuleFilter();
    renderBank();
    const saved = getState().mockActiveTest;
    if (saved) {
      const currentIds = runnerState?.questions.map(q => q.number).join("|");
      const savedIds = (saved.questionNumbers || []).join("|");
      if (currentIds !== savedIds) resumeTest(saved);
      else showMockView("runner");
    }
    else if (runnerState) { clearInterval(attemptTimer); attemptTimer=null; runnerState=null; }
    if (!getState().mockActiveTest && lastAttemptView) { renderResults(lastAttemptView.attempt, lastAttemptView.questions, lastAttemptView.auto); showMockView("results"); }
    else if (!getState().mockActiveTest) showMockView("bank");
  }
  function cancelActiveTest() {
    clearInterval(attemptTimer); attemptTimer=null; runnerState=null; lastAttemptView=null;
    if (app) { getState().mockActiveTest=null; persist(); }
  }
  window.MockStudio = { init, refresh, cancelActiveTest };
})();
