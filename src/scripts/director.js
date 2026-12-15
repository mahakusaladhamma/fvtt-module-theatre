import { normalize, paint } from "./appearance.js";
import { toolbar } from "./toolbar.js";
export const modes = {
    classic: "Classic", cinematic: "Cinematic", "visual-novel": "Visual Novel",
    profile: "Profile", "profile-dialogue": "Profile Dialogue"
};
export const initial = {mode:"classic", cast:[], focus:null, names:false, visible:true, highlight:true};

function actorFor(ref) {
    const key = ref?.id ?? ref;
    const direct = game.actors.get(key);
    if (direct) return direct;
    const matches = game.actors.filter(a => a.name === key);
    if (matches.length !== 1) throw Error("Actor missing or ambiguous. Select a world actor by ID.");
    return matches[0];
}

function stage(s, ref) {
    const actor = actorFor(ref);
    if (s.mode === "classic") s.mode = "cinematic";
    let card = s.cast.find(c => c.id === actor.id);
    if (!card) {
        card = {id:actor.id, image:actor.flags?.theatre?.baseinsert || actor.img};
        s.cast.push(card);
    }
    return card;
}

export function createDirector(read, write) {
    let queue = Promise.resolve();
    function edit(change) {
        const job = queue.then(async () => {
            if (!game.user.isGM) throw Error("Only a GM can direct Theatre.");
            const s = structuredClone(read());
            change(s);
            for (const card of s.cast) {
                delete card.label;
                if (card.reveal ?? s.names) {
                    const a = game.actors.get(card.id);
                    card.label = a?.flags?.theatre?.name || a?.name || "";
                }
            }
            await write(s);
        });
        queue = job.catch(() => {});
        return job;
    }
    return {
        setAppearance: (values,ref=null) => edit(s => {
            if (ref == null) {
                s.appearance = values == null ? {} : {...s.appearance,...normalize(values)};
                return;
            }
            const id = actorFor(ref).id;
            s.overrides ??= {};
            if (values == null) delete s.overrides[id];
            else s.overrides[id] = {...s.overrides[id],...normalize(values)};
        }),
        getPresentation: () => structuredClone(read()),
        clearDialogue: () => edit(s => {
            for (const c of s.cast) { delete c.text; delete c.reveal; }
        }),
        setMode: mode => edit(s => {
            if (!Object.hasOwn(modes, mode)) throw Error("Unknown Theatre mode");
            s.mode = mode;
        }),
        setNamesVisible: value => edit(s => {
            s.names = Boolean(value);
            for (const c of s.cast) delete c.reveal;
        }),
        setDialogueVisible: value => edit(s => {
            s.mode = s.mode.startsWith("profile")
                ? (value ? "profile-dialogue" : "profile")
                : (value ? "visual-novel" : "cinematic");
        }),
        setVisible: value => edit(s => { s.visible = Boolean(value); }),
        setHighlight: value => edit(s => { s.highlight = Boolean(value); }),
        focusActor: ref => edit(s => { s.focus = ref == null ? null : stage(s,ref).id; }),
        unstageActor: ref => edit(s => {
            const id = s.cast.find(c => c.id === ref)?.id ?? actorFor(ref).id;
            s.cast = s.cast.filter(c => c.id !== id);
            if (s.focus === id) s.focus = null;
        }),
        clearCast: () => edit(s => { s.cast = []; s.focus = null; }),
        stageActor: ref => edit(s => { stage(s,ref); }),
        speak: (ref,{text,revealName}={}) => edit(s => {
            if (typeof text !== "string" || !text.trim()) throw Error("Enter dialogue first.");
            const c = stage(s,ref);
            s.focus = c.id;
            c.text = text;
            c.reveal = typeof revealName === "boolean" ? revealName : null;
        })
    };
}

export function el(parent, tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
}

export function render(root,s) {
    root.replaceChildren();
    document.body.classList.toggle("theatre-curtain",!s.visible);
    document.body.classList.toggle("theatre-directed", s.mode !== "classic");
    if (s.mode === "classic" || !s.visible || !s.cast.length) return;
    const profiles = s.mode.startsWith("profile");
    root.className = profiles ? "profiles" : "wide";
    const row = el(root,"div","cast");
    const apply = (node,c) => paint(node,{...s.appearance,...s.overrides?.[c.id]});
    const talk = (parent,c) => {
        const box = el(parent,"div","speech");
        apply(box,c);
        if (c.label) el(box,"strong","name",c.label);
        el(box,"div","words",c.text);
    };
    for (const c of s.cast) {
        const active = s.focus === c.id;
        const card = el(row,"div", "role" + (s.highlight && s.focus && !active ? " dim" : ""));
        apply(card,c);
        const frame = el(card,"div","frame");
        const img = el(frame,"img","art");
        img.alt = "";
        img.src = c.image;
        if (s.mode === "profile-dialogue" && c.text) talk(card,c);
        else if (s.mode === "visual-novel" && active && c.text) talk(root,c);
        else if (c.label) el(frame,"strong","name",c.label);
    }
}

export function install(api) {
    let root, refresh;
    const read = () => game.settings.get("theatre","direction");
    Hooks.once("init", () => game.settings.register("theatre","direction", {
        scope:"world", config:false, type:Object, default:initial,
        onChange: s => { if (root) render(root,s); refresh?.(); }
    }));
    Hooks.once("ready", () => {
        root = el(document.body,"section","");
        root.id = "theatre-scene";
        root.setAttribute("aria-live","polite");
        Object.assign(api,createDirector(read,s => game.settings.set("theatre","direction",s)));
        if (game.user.isGM) refresh = toolbar(api,read);
        render(root,read());
    });
}
